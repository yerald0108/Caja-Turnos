import { getDb, runInTransaction, type DbExecutor } from '@/db/client';
import {
  fromCountRows,
  toCountRows,
  totalOfCounts,
  type CashCounts,
  type CountRow,
} from '@/domain/cash-count';
import { reconcile, type Reconciliation } from '@/domain/cash-reconciliation';
import { AppError } from '@/domain/errors';
import type {
  CashMovement,
  CashMovementCategory,
  CashMovementDirection,
} from '@/domain/models/cash-movement';
import type { ProductCountLine, ShiftProductCounts } from '@/domain/models/product-count';
import type { Shift } from '@/domain/models/shift';
import { expectedAtClose } from '@/domain/shift-close';
import { buildShiftSummary, type ShiftSummary } from '@/domain/shift-summary';
import { nowMs } from '@/lib/date';
import { newId } from '@/lib/id';
import { insertCashMovement, listCashMovements } from '@/repositories/cash-movement.repository';
import { listSalesForSummary } from '@/repositories/sale.repository';
import {
  closeShiftRow,
  getLastClosedShift,
  getOpenShift,
  getShiftById,
  insertShift,
  listCashCounts,
  listClosedShifts,
  replaceCashCounts,
  setOpeningCash,
} from '@/repositories/shift.repository';
import { listWastesForShift } from '@/repositories/stock-movement.repository';
import { loadShiftProductCounts, persistProductCount } from '@/services/product-count.service';

const HISTORY_LIMIT = 60;

export type OpeningContext = {
  /** Dinero con el que empezó el turno anterior. Null si nunca se ha cerrado un turno. */
  previousOpeningCash: number | null;
};

export type ShiftSnapshot = {
  shift: Shift;
  summary: ShiftSummary;
  movements: CashMovement[];
};

export type ShiftDetail = ShiftSnapshot & {
  /** Billetes contados al cerrar el turno. Vacío si el turno sigue abierto. */
  closingCounts: CountRow[];
  /** Conteos de productos hechos al empezar y al cerrar el turno. */
  productCounts: ShiftProductCounts;
};

export type ShiftHistoryEntry = {
  shift: Shift;
  summary: ShiftSummary;
};

export type NewCashMovementInput = {
  direction: CashMovementDirection;
  category: CashMovementCategory;
  amount: number;
  note: string | null;
};

export type CloseShiftResult = {
  expectedCash: number;
  countedCash: number;
  reconciliation: Reconciliation;
};

export type CloseDefaults = {
  /** Tasa del dólar con la que se cerró el último turno. 0 si nunca se anotó. */
  usdRate: number;
  eurRate: number;
};

export async function getCurrentShift(): Promise<Shift | null> {
  const db = await getDb();
  return getOpenShift(db);
}

export async function loadOpeningContext(): Promise<OpeningContext> {
  const db = await getDb();
  const last = await getLastClosedShift(db);
  return { previousOpeningCash: last?.openingCash ?? null };
}

/**
 * Abre un turno con el dinero que hay en caja, en CUP enteros.
 * Si se hizo un conteo de productos antes de abrir, se guarda junto con el turno.
 */
export async function openShift(
  openingCash: number,
  productCount: readonly ProductCountLine[] | null = null,
): Promise<Shift> {
  if (!Number.isSafeInteger(openingCash) || openingCash < 0) {
    throw new RangeError('El dinero en caja debe ser un monto entero, mayor o igual a cero');
  }

  return runInTransaction(async (tx) => {
    if (await getOpenShift(tx)) {
      throw new AppError('SHIFT_ALREADY_OPEN', 'Ya hay un turno abierto');
    }

    const last = await getLastClosedShift(tx);
    const id = newId();

    await insertShift(tx, {
      id,
      openedAt: nowMs(),
      openingCash,
      previousClosingCash: last?.countedCash ?? null,
    });

    if (productCount) {
      await persistProductCount(tx, id, 'opening', productCount);
    }

    const shift = await getShiftById(tx, id);
    if (!shift) {
      throw new Error('No se pudo leer el turno recién creado');
    }
    return shift;
  });
}

async function readSnapshot(db: DbExecutor, shiftId: string): Promise<ShiftSnapshot | null> {
  const shift = await getShiftById(db, shiftId);
  if (!shift) {
    return null;
  }

  const sales = await listSalesForSummary(db, shiftId);
  const movements = await listCashMovements(db, shiftId);
  const wastes = await listWastesForShift(db, shiftId);

  const summary = buildShiftSummary({
    openingCash: shift.openingCash,
    sales,
    cashMovements: movements.map((movement) => ({
      direction: movement.direction,
      amount: movement.amount,
    })),
    wastes,
  });

  return { shift, summary, movements };
}

export async function loadShiftSnapshot(shiftId: string): Promise<ShiftSnapshot | null> {
  const db = await getDb();
  return readSnapshot(db, shiftId);
}

/** Turnos cerrados con su resumen, del más reciente al más antiguo. */
export async function loadShiftHistory(): Promise<ShiftHistoryEntry[]> {
  const db = await getDb();
  const shifts = await listClosedShifts(db, HISTORY_LIMIT);

  const entries: ShiftHistoryEntry[] = [];
  for (const shift of shifts) {
    const snapshot = await readSnapshot(db, shift.id);
    if (snapshot) {
      entries.push({ shift: snapshot.shift, summary: snapshot.summary });
    }
  }
  return entries;
}

/** Todo lo de un turno: resumen, billetes del cierre y conteos de productos. */
export async function loadShiftDetail(shiftId: string): Promise<ShiftDetail | null> {
  const db = await getDb();
  const snapshot = await readSnapshot(db, shiftId);
  if (!snapshot) {
    return null;
  }
  const rows = await listCashCounts(db, shiftId, 'closing');
  const productCounts = await loadShiftProductCounts(shiftId);
  return { ...snapshot, closingCounts: toCountRows(fromCountRows(rows)), productCounts };
}

/** El último turno cerrado con su resumen. Es la base para comparar con el turno actual. */
export async function loadPreviousShift(): Promise<ShiftHistoryEntry | null> {
  const db = await getDb();
  const last = await getLastClosedShift(db);
  if (!last) {
    return null;
  }
  const snapshot = await readSnapshot(db, last.id);
  return snapshot ? { shift: snapshot.shift, summary: snapshot.summary } : null;
}

export async function addCashMovement(
  shiftId: string,
  input: NewCashMovementInput,
): Promise<CashMovement> {
  return runInTransaction(async (tx) => {
    const shift = await getShiftById(tx, shiftId);
    if (!shift || shift.status !== 'open') {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya está cerrado');
    }

    const movement: CashMovement = {
      id: newId(),
      shiftId,
      direction: input.direction,
      category: input.category,
      amount: input.amount,
      note: input.note,
      createdAt: nowMs(),
    };
    await insertCashMovement(tx, movement);
    return movement;
  });
}

/** Valores con los que se rellena el cierre para no escribir la tasa de cero cada día. */
export async function loadCloseDefaults(): Promise<CloseDefaults> {
  const db = await getDb();
  const last = await getLastClosedShift(db);
  return { usdRate: last?.usdRate ?? 0, eurRate: last?.eurRate ?? 0 };
}

export type CloseShiftInput = {
  counts: CashCounts;
  /** Fondo inicial corregido al cerrar. Si es igual al del turno, no cambia nada. */
  openingCash: number;
  /** Retiros o pagos en efectivo que no estaban registrados. Se guardan como un retiro del turno. */
  extraWithdrawal: number;
  usd: { amount: number; rate: number };
  eur: { amount: number; rate: number };
  /** Transferencias recibidas según el usuario. Null si no las anotó. */
  countedTransfers: number | null;
  /** Conteo de productos hecho al cerrar. Null si no se contó. */
  productCount: readonly ProductCountLine[] | null;
  note?: string | null;
};

function assertWholeMoney(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} debe ser un monto entero, mayor o igual a cero`);
  }
}

/** El cierre usa el contador de billetes: se guarda el conteo y se compara con lo esperado. */
export async function closeShift(
  shiftId: string,
  input: CloseShiftInput,
): Promise<CloseShiftResult> {
  assertWholeMoney(input.openingCash, 'El fondo inicial');
  assertWholeMoney(input.extraWithdrawal, 'El retiro');
  assertWholeMoney(input.usd.amount, 'Los dólares');
  assertWholeMoney(input.usd.rate, 'La tasa del dólar');
  assertWholeMoney(input.eur.amount, 'Los euros');
  assertWholeMoney(input.eur.rate, 'La tasa del euro');
  if (input.countedTransfers !== null) {
    assertWholeMoney(input.countedTransfers, 'Las transferencias recibidas');
  }
  if (
    (input.usd.amount > 0 && input.usd.rate === 0) ||
    (input.eur.amount > 0 && input.eur.rate === 0)
  ) {
    throw new RangeError('Falta la tasa de cambio de los dólares o euros');
  }

  return runInTransaction(async (tx) => {
    const current = await getShiftById(tx, shiftId);
    if (!current || current.status !== 'open') {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya está cerrado');
    }

    if (input.openingCash !== current.openingCash) {
      await setOpeningCash(tx, shiftId, input.openingCash);
    }

    // El retiro escrito al cerrar se registra antes de calcular lo esperado, para que cuente.
    if (input.extraWithdrawal > 0) {
      await insertCashMovement(tx, {
        id: newId(),
        shiftId,
        direction: 'out',
        category: 'withdrawal',
        amount: input.extraWithdrawal,
        note: 'Registrado al cerrar el turno',
        createdAt: nowMs(),
      });
    }

    const snapshot = await readSnapshot(tx, shiftId);
    if (!snapshot) {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya no existe');
    }

    const { summary } = snapshot;
    const expectedCash = expectedAtClose({
      openingCash: summary.openingCash,
      cashSales: summary.cashSales,
      cashIn: summary.cashIn,
      cashOut: summary.cashOut,
      extraWithdrawal: 0,
      foreignCup: input.usd.amount * input.usd.rate + input.eur.amount * input.eur.rate,
    });
    if (expectedCash < 0) {
      throw new RangeError(
        'El efectivo esperado no puede ser negativo. Revisa el fondo, los retiros y los dólares o euros.',
      );
    }

    const countedCash = totalOfCounts(input.counts);
    const reconciliation = reconcile(expectedCash, countedCash);

    await closeShiftRow(tx, {
      id: shiftId,
      closedAt: nowMs(),
      expectedCash,
      countedCash,
      cashDifference: reconciliation.difference,
      note: input.note ?? null,
      usdAmount: input.usd.amount,
      usdRate: input.usd.rate,
      eurAmount: input.eur.amount,
      eurRate: input.eur.rate,
      countedTransfers: input.countedTransfers,
    });
    await replaceCashCounts(tx, shiftId, 'closing', toCountRows(input.counts));

    if (input.productCount) {
      await persistProductCount(tx, shiftId, 'closing', input.productCount);
    }

    return { expectedCash, countedCash, reconciliation };
  });
}