import type { DbExecutor } from '@/db/client';
import type {
  CashMovement,
  CashMovementCategory,
  CashMovementDirection,
} from '@/domain/models/cash-movement';

type CashMovementRow = {
  id: string;
  shift_id: string;
  direction: string;
  category: string;
  amount: number;
  note: string | null;
  created_at: number;
};

function toCashMovement(row: CashMovementRow): CashMovement {
  return {
    id: row.id,
    shiftId: row.shift_id,
    direction: row.direction as CashMovementDirection,
    category: row.category as CashMovementCategory,
    amount: row.amount,
    note: row.note,
    createdAt: row.created_at,
  };
}

export async function insertCashMovement(db: DbExecutor, movement: CashMovement): Promise<void> {
  await db.runAsync(
    `INSERT INTO cash_movements (id, shift_id, direction, category, amount, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    movement.id,
    movement.shiftId,
    movement.direction,
    movement.category,
    movement.amount,
    movement.note,
    movement.createdAt,
  );
}

export async function listCashMovements(
  db: DbExecutor,
  shiftId: string,
): Promise<CashMovement[]> {
  const rows = await db.getAllAsync<CashMovementRow>(
    `SELECT id, shift_id, direction, category, amount, note, created_at
       FROM cash_movements
      WHERE shift_id = ?
      ORDER BY created_at DESC`,
    shiftId,
  );
  return rows.map(toCashMovement);
}