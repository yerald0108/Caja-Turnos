import type { StockMovementType } from '@/constants/stock-reasons';
import type { DbExecutor } from '@/db/client';
import type { StockMovement } from '@/domain/models/stock-movement';
import type { SummaryWaste } from '@/domain/shift-summary';
import type { ShiftStockEvent } from '@/domain/models/shift-report';

export async function insertStockMovement(
  db: DbExecutor,
  movement: StockMovement,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO stock_movements
       (id, product_id, type, quantity_milli, cost_per_base_milli, reason, note, sale_id, shift_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    movement.id,
    movement.productId,
    movement.type,
    movement.quantityMilli,
    movement.costPerBaseMilli,
    movement.reason,
    movement.note,
    movement.saleId,
    movement.shiftId,
    movement.createdAt,
  );
}

type StockMovementRow = {
  id: string;
  product_id: string;
  type: string;
  quantity_milli: number;
  cost_per_base_milli: number;
  reason: string | null;
  note: string | null;
  sale_id: string | null;
  shift_id: string | null;
  created_at: number;
};

function toStockMovement(row: StockMovementRow): StockMovement {
  return {
    id: row.id,
    productId: row.product_id,
    type: row.type as StockMovementType,
    quantityMilli: row.quantity_milli,
    costPerBaseMilli: row.cost_per_base_milli,
    reason: row.reason,
    note: row.note,
    saleId: row.sale_id,
    shiftId: row.shift_id,
    createdAt: row.created_at,
  };
}

/** Movimientos de un producto, del más reciente al más antiguo. */
export async function listMovementsOfProduct(
  db: DbExecutor,
  productId: string,
  limit: number,
): Promise<StockMovement[]> {
  const rows = await db.getAllAsync<StockMovementRow>(
    `SELECT id, product_id, type, quantity_milli, cost_per_base_milli, reason, note,
            sale_id, shift_id, created_at
       FROM stock_movements
      WHERE product_id = ?
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?`,
    productId,
    limit,
  );
  return rows.map(toStockMovement);
}

/** Mermas registradas durante un turno, para calcular la ganancia neta. */
export async function listWastesForShift(
  db: DbExecutor,
  shiftId: string,
): Promise<SummaryWaste[]> {
  const rows = await db.getAllAsync<{ quantity_milli: number; cost_per_base_milli: number }>(
    `SELECT quantity_milli, cost_per_base_milli
       FROM stock_movements
      WHERE shift_id = ? AND type = 'waste'`,
    shiftId,
  );
  return rows.map((row) => ({
    quantityMilli: row.quantity_milli,
    costPerBaseMilli: row.cost_per_base_milli,
  }));
}

type ShiftStockEventRow = {
  id: string;
  product_id: string;
  product_name: string;
  base_unit: string;
  type: string;
  quantity_milli: number;
  cost_per_base_milli: number;
  reason: string | null;
  note: string | null;
  created_at: number;
};

/** Entradas, salidas y mermas registradas a mano durante un turno, de la más reciente a la más antigua. */
export async function listShiftStockEvents(
  db: DbExecutor,
  shiftId: string,
): Promise<ShiftStockEvent[]> {
  const rows = await db.getAllAsync<ShiftStockEventRow>(
    `SELECT m.id, m.product_id, p.name AS product_name, p.base_unit AS base_unit, m.type,
            m.quantity_milli, m.cost_per_base_milli, m.reason, m.note, m.created_at
       FROM stock_movements m
       JOIN products p ON p.id = m.product_id
      WHERE m.shift_id = ?
        AND m.type IN ('purchase', 'manual_in', 'manual_out', 'waste')
      ORDER BY m.created_at DESC, m.rowid DESC`,
    shiftId,
  );
  return rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    baseUnit: row.base_unit,
    type: row.type as StockMovementType,
    quantityMilli: row.quantity_milli,
    costPerBaseMilli: row.cost_per_base_milli,
    reason: row.reason,
    note: row.note,
    createdAt: row.created_at,
  }));
}