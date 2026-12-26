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
import type { Shift } from '@/domain/models/shift';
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
} from '@/repositories/shift.repository';
import { listWastesForShift } from '@/repositories/stock-movement.repository';

const HISTORY_LIMIT = 60;

export type OpeningContext = {
  /** Efectivo con el que cerró el turno anterior. Null si nunca se ha cerrado un turno. */
  previousClosingCash: number | null;
};

export type ShiftSnapshot = {
  shift: Shift;
  summary: ShiftSummary;
  movements: CashMovement[];
};

export type ShiftDetail = ShiftSnapshot & {
  /** Billetes contados al cerrar el turno. Vacío si el turno sigue abierto. */
  closingCounts: CountRow[];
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

export async function getCurrentShift(): Promise<Shift | null> {
  const db = await getDb();
  return getOpenShift(db);
}

export async function loadOpeningContext(): Promise<OpeningContext> {
  const db = await getDb();
  const last = await getLastClosedShift(db);
  return { previousClosingCash: last?.countedCash ?? null };
}

/** Abre un turno con el dinero que hay en caja, en CUP enteros. */
export async function openShift(openingCash: number): Promise<Shift> {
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

/** Todo lo de un turno, incluido el conteo de billetes del cierre si ya está cerrado. */
export async function loadShiftDetail(shiftId: string): Promise<ShiftDetail | null> {
  const db = await getDb();
  const snapshot = await readSnapshot(db, shiftId);
  if (!snapshot) {
    return null;
  }
  const rows = await listCashCounts(db, shiftId, 'closing');
  return { ...snapshot, closingCounts: toCountRows(fromCountRows(rows)) };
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

/** El cierre sí usa el contador de billetes: se guarda el conteo y se compara con lo esperado. */
export async function closeShift(
  shiftId: string,
  counts: CashCounts,
  note: string | null = null,
): Promise<CloseShiftResult> {
  return runInTransaction(async (tx) => {
    const snapshot = await readSnapshot(tx, shiftId);
    if (!snapshot || snapshot.shift.status !== 'open') {
      throw new AppError('SHIFT_NOT_OPEN', 'El turno ya está cerrado');
    }

    const expectedCash = snapshot.summary.expectedCash;
    const countedCash = totalOfCounts(counts);
    const reconciliation = reconcile(expectedCash, countedCash);

    await closeShiftRow(tx, {
      id: shiftId,
      closedAt: nowMs(),
      expectedCash,
      countedCash,
      cashDifference: reconciliation.difference,
      note,
    });
    await replaceCashCounts(tx, shiftId, 'closing', toCountRows(counts));

    return { expectedCash, countedCash, reconciliation };
  });
}