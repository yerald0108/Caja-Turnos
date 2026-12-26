import type { PaymentMethod } from '@/constants/payment-methods';
import type { DbExecutor } from '@/db/client';
import type { Sale, SaleItem, SaleStatus } from '@/domain/models/sale';
import type { SummarySale } from '@/domain/shift-summary';
import type { TopProduct } from '@/domain/models/shift-report';

type SummarySaleRow = {
  status: string;
  payment_method: string;
  total: number;
  total_cost_milli: number;
};

export async function listSalesForSummary(
  db: DbExecutor,
  shiftId: string,
): Promise<SummarySale[]> {
  const rows = await db.getAllAsync<SummarySaleRow>(
    `SELECT status, payment_method, total, total_cost_milli
       FROM sales
      WHERE shift_id = ?`,
    shiftId,
  );
  return rows.map((row) => ({
    status: row.status as SummarySale['status'],
    paymentMethod: row.payment_method as PaymentMethod,
    total: row.total,
    totalCostMilli: row.total_cost_milli,
  }));
}

/** Número de la próxima venta dentro del turno: Venta #1, #2, #3... */
export async function nextSaleNumber(db: DbExecutor, shiftId: string): Promise<number> {
  const row = await db.getFirstAsync<{ next_number: number }>(
    'SELECT COALESCE(MAX(number), 0) + 1 AS next_number FROM sales WHERE shift_id = ?',
    shiftId,
  );
  return row?.next_number ?? 1;
}

export async function insertSale(db: DbExecutor, sale: Sale): Promise<void> {
  await db.runAsync(
    `INSERT INTO sales
       (id, shift_id, number, status, payment_method, total, total_cost_milli,
        cash_received, change_given, created_at, voided_at, void_reason, replaces_sale_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    sale.id,
    sale.shiftId,
    sale.number,
    sale.status,
    sale.paymentMethod,
    sale.total,
    sale.totalCostMilli,
    sale.cashReceived,
    sale.changeGiven,
    sale.createdAt,
    sale.voidedAt,
    sale.voidReason,
    sale.replacesSaleId,
  );
}

export async function insertSaleItem(db: DbExecutor, item: SaleItem): Promise<void> {
  await db.runAsync(
    `INSERT INTO sale_items
       (id, sale_id, product_id, presentation_id, product_name, presentation_name,
        quantity_milli, base_quantity_milli, unit_price, cost_per_base_milli,
        line_total, line_cost_milli)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    item.id,
    item.saleId,
    item.productId,
    item.presentationId,
    item.productName,
    item.presentationName,
    item.quantityMilli,
    item.baseQuantityMilli,
    item.unitPrice,
    item.costPerBaseMilli,
    item.lineTotal,
    item.lineCostMilli,
  );
}

type SaleRow = {
  id: string;
  shift_id: string;
  number: number;
  status: string;
  payment_method: string;
  total: number;
  total_cost_milli: number;
  cash_received: number | null;
  change_given: number | null;
  created_at: number;
  voided_at: number | null;
  void_reason: string | null;
  replaces_sale_id: string | null;
};

const SALE_COLUMNS =
  'id, shift_id, number, status, payment_method, total, total_cost_milli, cash_received, change_given, created_at, voided_at, void_reason, replaces_sale_id';

function toSale(row: SaleRow): Sale {
  return {
    id: row.id,
    shiftId: row.shift_id,
    number: row.number,
    status: row.status as SaleStatus,
    paymentMethod: row.payment_method as PaymentMethod,
    total: row.total,
    totalCostMilli: row.total_cost_milli,
    cashReceived: row.cash_received,
    changeGiven: row.change_given,
    createdAt: row.created_at,
    voidedAt: row.voided_at,
    voidReason: row.void_reason,
    replacesSaleId: row.replaces_sale_id,
  };
}

type SaleItemRow = {
  id: string;
  sale_id: string;
  product_id: string;
  presentation_id: string;
  product_name: string;
  presentation_name: string;
  quantity_milli: number;
  base_quantity_milli: number;
  unit_price: number;
  cost_per_base_milli: number;
  line_total: number;
  line_cost_milli: number;
};

function toSaleItem(row: SaleItemRow): SaleItem {
  return {
    id: row.id,
    saleId: row.sale_id,
    productId: row.product_id,
    presentationId: row.presentation_id,
    productName: row.product_name,
    presentationName: row.presentation_name,
    quantityMilli: row.quantity_milli,
    baseQuantityMilli: row.base_quantity_milli,
    unitPrice: row.unit_price,
    costPerBaseMilli: row.cost_per_base_milli,
    lineTotal: row.line_total,
    lineCostMilli: row.line_cost_milli,
  };
}

export async function getSaleById(db: DbExecutor, id: string): Promise<Sale | null> {
  const row = await db.getFirstAsync<SaleRow>(
    `SELECT ${SALE_COLUMNS} FROM sales WHERE id = ?`,
    id,
  );
  return row ? toSale(row) : null;
}

/** Ventas de un turno, de la más reciente a la más antigua. */
export async function listSalesOfShift(db: DbExecutor, shiftId: string): Promise<Sale[]> {
  const rows = await db.getAllAsync<SaleRow>(
    `SELECT ${SALE_COLUMNS} FROM sales WHERE shift_id = ? ORDER BY number DESC`,
    shiftId,
  );
  return rows.map(toSale);
}

export async function listSaleItems(db: DbExecutor, saleId: string): Promise<SaleItem[]> {
  const rows = await db.getAllAsync<SaleItemRow>(
    `SELECT id, sale_id, product_id, presentation_id, product_name, presentation_name,
            quantity_milli, base_quantity_milli, unit_price, cost_per_base_milli,
            line_total, line_cost_milli
       FROM sale_items
      WHERE sale_id = ?
      ORDER BY rowid`,
    saleId,
  );
  return rows.map(toSaleItem);
}

export async function listSaleItemsOfShift(db: DbExecutor, shiftId: string): Promise<SaleItem[]> {
  const rows = await db.getAllAsync<SaleItemRow>(
    `SELECT si.id, si.sale_id, si.product_id, si.presentation_id, si.product_name,
            si.presentation_name, si.quantity_milli, si.base_quantity_milli, si.unit_price,
            si.cost_per_base_milli, si.line_total, si.line_cost_milli
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
      WHERE s.shift_id = ?
      ORDER BY si.rowid`,
    shiftId,
  );
  return rows.map(toSaleItem);
}

export async function markSaleVoided(
  db: DbExecutor,
  update: { id: string; voidedAt: number; reason: string | null },
): Promise<void> {
  await db.runAsync(
    `UPDATE sales SET status = 'voided', voided_at = ?, void_reason = ? WHERE id = ?`,
    update.voidedAt,
    update.reason,
    update.id,
  );
}

/** Venta que reemplazó a esta al corregirla, si existe. */
export async function findReplacementSale(
  db: DbExecutor,
  saleId: string,
): Promise<{ id: string; number: number } | null> {
  return db.getFirstAsync<{ id: string; number: number }>(
    'SELECT id, number FROM sales WHERE replaces_sale_id = ? LIMIT 1',
    saleId,
  );
}

type TopProductRow = {
  product_id: string;
  product_name: string;
  base_unit: string;
  base_quantity_milli: number;
  total: number;
};

/** Productos más vendidos de un turno, por dinero cobrado. Solo cuenta ventas no anuladas. */
export async function listTopProductsOfShift(
  db: DbExecutor,
  shiftId: string,
  limit: number,
): Promise<TopProduct[]> {
  const rows = await db.getAllAsync<TopProductRow>(
    `SELECT si.product_id AS product_id,
            p.name AS product_name,
            p.base_unit AS base_unit,
            SUM(si.base_quantity_milli) AS base_quantity_milli,
            SUM(si.line_total) AS total
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
      WHERE s.shift_id = ? AND s.status = 'completed'
      GROUP BY si.product_id
      ORDER BY total DESC, base_quantity_milli DESC
      LIMIT ?`,
    shiftId,
    limit,
  );
  return rows.map((row) => ({
    productId: row.product_id,
    productName: row.product_name,
    baseUnit: row.base_unit,
    baseQuantityMilli: row.base_quantity_milli,
    total: row.total,
  }));
}