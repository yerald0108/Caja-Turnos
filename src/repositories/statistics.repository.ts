import type { PaymentMethod } from '@/constants/payment-methods';
import type { DbExecutor } from '@/db/client';
import type { StatItem, StatSale, StatWaste } from '@/domain/statistics';

type SaleRow = {
  created_at: number;
  payment_method: string;
  total: number;
  total_cost_milli: number;
};

/** Ventas cobradas (no anuladas) entre dos instantes: `from` incluido, `to` no. */
export async function listCompletedSalesBetween(
  db: DbExecutor,
  from: number,
  to: number,
): Promise<StatSale[]> {
  const rows = await db.getAllAsync<SaleRow>(
    `SELECT created_at, payment_method, total, total_cost_milli
       FROM sales
      WHERE status = 'completed' AND created_at >= ? AND created_at < ?`,
    from,
    to,
  );
  return rows.map((row) => ({
    createdAt: row.created_at,
    paymentMethod: row.payment_method as PaymentMethod,
    total: row.total,
    totalCostMilli: row.total_cost_milli,
  }));
}

type ItemRow = {
  sale_id: string;
  created_at: number;
  product_id: string;
  product_name: string;
  category: string | null;
  base_unit: string;
  line_total: number;
  line_cost_milli: number;
};

export async function listSaleItemsBetween(
  db: DbExecutor,
  from: number,
  to: number,
): Promise<StatItem[]> {
  const rows = await db.getAllAsync<ItemRow>(
    `SELECT si.sale_id AS sale_id,
            s.created_at AS created_at,
            si.product_id AS product_id,
            si.product_name AS product_name,
            p.category AS category,
            p.base_unit AS base_unit,
            si.line_total AS line_total,
            si.line_cost_milli AS line_cost_milli
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
      WHERE s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?`,
    from,
    to,
  );
  return rows.map((row) => ({
    saleId: row.sale_id,
    createdAt: row.created_at,
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    baseUnit: row.base_unit,
    lineTotal: row.line_total,
    lineCostMilli: row.line_cost_milli,
  }));
}

export async function listWastesBetween(
  db: DbExecutor,
  from: number,
  to: number,
): Promise<StatWaste[]> {
  const rows = await db.getAllAsync<{
    quantity_milli: number;
    cost_per_base_milli: number;
    created_at: number;
  }>(
    `SELECT quantity_milli, cost_per_base_milli, created_at
       FROM stock_movements
      WHERE type = 'waste' AND created_at >= ? AND created_at < ?`,
    from,
    to,
  );
  return rows.map((row) => ({
    quantityMilli: row.quantity_milli,
    costPerBaseMilli: row.cost_per_base_milli,
    createdAt: row.created_at,
  }));
}