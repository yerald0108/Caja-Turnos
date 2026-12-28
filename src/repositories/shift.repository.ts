import type { DbExecutor } from '@/db/client';
import type { CountRow } from '@/domain/cash-count';
import type { CashCountKind, Shift, ShiftStatus } from '@/domain/models/shift';

type ShiftRow = {
  id: string;
  status: string;
  opened_at: number;
  closed_at: number | null;
  opening_cash: number;
  previous_closing_cash: number | null;
  expected_cash: number | null;
  counted_cash: number | null;
  cash_difference: number | null;
  note: string | null;
  usd_amount: number;
  usd_rate: number;
  eur_amount: number;
  eur_rate: number;
  counted_transfers: number | null;
};

const COLUMNS =
  'id, status, opened_at, closed_at, opening_cash, previous_closing_cash, expected_cash, counted_cash, cash_difference, note, usd_amount, usd_rate, eur_amount, eur_rate, counted_transfers';

function toShift(row: ShiftRow): Shift {
  return {
    id: row.id,
    status: row.status as ShiftStatus,
    openedAt: row.opened_at,
    closedAt: row.closed_at,
    openingCash: row.opening_cash,
    previousClosingCash: row.previous_closing_cash,
    expectedCash: row.expected_cash,
    countedCash: row.counted_cash,
    cashDifference: row.cash_difference,
    note: row.note,
    usdAmount: row.usd_amount,
    usdRate: row.usd_rate,
    eurAmount: row.eur_amount,
    eurRate: row.eur_rate,
    countedTransfers: row.counted_transfers,
  };
}

export async function getOpenShift(db: DbExecutor): Promise<Shift | null> {
  const row = await db.getFirstAsync<ShiftRow>(
    `SELECT ${COLUMNS} FROM shifts WHERE status = 'open' LIMIT 1`,
  );
  return row ? toShift(row) : null;
}

export async function getShiftById(db: DbExecutor, id: string): Promise<Shift | null> {
  const row = await db.getFirstAsync<ShiftRow>(
    `SELECT ${COLUMNS} FROM shifts WHERE id = ?`,
    id,
  );
  return row ? toShift(row) : null;
}

export async function getLastClosedShift(db: DbExecutor): Promise<Shift | null> {
  const row = await db.getFirstAsync<ShiftRow>(
    `SELECT ${COLUMNS} FROM shifts WHERE status = 'closed' ORDER BY closed_at DESC LIMIT 1`,
  );
  return row ? toShift(row) : null;
}

export type NewShiftRow = {
  id: string;
  openedAt: number;
  openingCash: number;
  previousClosingCash: number | null;
};

export async function insertShift(db: DbExecutor, shift: NewShiftRow): Promise<void> {
  await db.runAsync(
    `INSERT INTO shifts (id, status, opened_at, opening_cash, previous_closing_cash)
     VALUES (?, 'open', ?, ?, ?)`,
    shift.id,
    shift.openedAt,
    shift.openingCash,
    shift.previousClosingCash,
  );
}

/** Corrige el fondo inicial de un turno que sigue abierto. */
export async function setOpeningCash(
  db: DbExecutor,
  shiftId: string,
  openingCash: number,
): Promise<void> {
  await db.runAsync(
    "UPDATE shifts SET opening_cash = ? WHERE id = ? AND status = 'open'",
    openingCash,
    shiftId,
  );
}

export type ShiftClosing = {
  id: string;
  closedAt: number;
  expectedCash: number;
  countedCash: number;
  cashDifference: number;
  note: string | null;
  usdAmount: number;
  usdRate: number;
  eurAmount: number;
  eurRate: number;
  countedTransfers: number | null;
};

export async function closeShiftRow(db: DbExecutor, closing: ShiftClosing): Promise<void> {
  await db.runAsync(
    `UPDATE shifts
        SET status = 'closed', closed_at = ?, expected_cash = ?, counted_cash = ?,
            cash_difference = ?, note = ?,
            usd_amount = ?, usd_rate = ?, eur_amount = ?, eur_rate = ?, counted_transfers = ?
      WHERE id = ? AND status = 'open'`,
    closing.closedAt,
    closing.expectedCash,
    closing.countedCash,
    closing.cashDifference,
    closing.note,
    closing.usdAmount,
    closing.usdRate,
    closing.eurAmount,
    closing.eurRate,
    closing.countedTransfers,
    closing.id,
  );
}

export async function replaceCashCounts(
  db: DbExecutor,
  shiftId: string,
  kind: CashCountKind,
  rows: readonly CountRow[],
): Promise<void> {
  await db.runAsync('DELETE FROM shift_cash_counts WHERE shift_id = ? AND kind = ?', shiftId, kind);
  for (const row of rows) {
    await db.runAsync(
      `INSERT INTO shift_cash_counts (shift_id, kind, denomination, quantity)
       VALUES (?, ?, ?, ?)`,
      shiftId,
      kind,
      row.denomination,
      row.quantity,
    );
  }
}

export async function listCashCounts(
  db: DbExecutor,
  shiftId: string,
  kind: CashCountKind,
): Promise<{ denomination: number; quantity: number }[]> {
  return db.getAllAsync<{ denomination: number; quantity: number }>(
    `SELECT denomination, quantity FROM shift_cash_counts
      WHERE shift_id = ? AND kind = ?
      ORDER BY denomination`,
    shiftId,
    kind,
  );
}

/** Turnos cerrados, del más reciente al más antiguo. */
export async function listClosedShifts(db: DbExecutor, limit: number): Promise<Shift[]> {
  const rows = await db.getAllAsync<ShiftRow>(
    `SELECT ${COLUMNS} FROM shifts WHERE status = 'closed' ORDER BY closed_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(toShift);
}