import type { DbExecutor } from '@/db/client';
import type {
  ProductCount,
  ProductCountKind,
  ProductCountLine,
} from '@/domain/models/product-count';
import type { CountCandidate } from '@/domain/product-count';
import { newId } from '@/lib/id';

type CandidateRow = {
  id: string;
  name: string;
  base_unit: string;
  stock_milli: number;
  sales_net: number;
  other_net: number;
};

/**
 * Productos activos con su stock actual y lo que se movió desde `since`:
 * el neto de ventas (negativo al vender) y el de todo lo demás.
 */
export async function listCountCandidates(
  db: DbExecutor,
  since: number,
): Promise<CountCandidate[]> {
  const rows = await db.getAllAsync<CandidateRow>(
    `SELECT p.id AS id,
            p.name AS name,
            p.base_unit AS base_unit,
            s.stock_milli AS stock_milli,
            COALESCE(SUM(CASE WHEN m.type IN ('sale', 'sale_void') THEN m.quantity_milli END), 0) AS sales_net,
            COALESCE(SUM(CASE WHEN m.type NOT IN ('sale', 'sale_void') THEN m.quantity_milli END), 0) AS other_net
       FROM products p
       JOIN product_stock s ON s.product_id = p.id
       LEFT JOIN stock_movements m ON m.product_id = p.id AND m.created_at >= ?
      WHERE p.is_active = 1
      GROUP BY p.id
      ORDER BY p.name COLLATE NOCASE`,
    since,
  );

  return rows.map((row) => ({
    productId: row.id,
    name: row.name,
    baseUnit: row.base_unit,
    startMilli: row.stock_milli - row.sales_net - row.other_net,
    soldMilli: 0 - row.sales_net,
    otherMilli: row.other_net,
    expectedMilli: row.stock_milli,
  }));
}

export async function insertProductCount(
  db: DbExecutor,
  input: {
    id: string;
    shiftId: string;
    kind: ProductCountKind;
    createdAt: number;
    lines: readonly ProductCountLine[];
  },
): Promise<void> {
  await db.runAsync(
    'INSERT INTO product_counts (id, shift_id, kind, created_at) VALUES (?, ?, ?, ?)',
    input.id,
    input.shiftId,
    input.kind,
    input.createdAt,
  );

  for (const line of input.lines) {
    await db.runAsync(
      `INSERT INTO product_count_lines
         (id, count_id, product_id, product_name, base_unit, start_milli, sold_milli,
          other_milli, expected_milli, counted_milli)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      newId(),
      input.id,
      line.productId,
      line.productName,
      line.baseUnit,
      line.startMilli,
      line.soldMilli,
      line.otherMilli,
      line.expectedMilli,
      line.countedMilli,
    );
  }
}

type CountRow = { id: string; shift_id: string; kind: string; created_at: number };

type LineRow = {
  product_id: string;
  product_name: string;
  base_unit: string;
  start_milli: number;
  sold_milli: number;
  other_milli: number;
  expected_milli: number;
  counted_milli: number | null;
};

/** Los conteos de un turno (como máximo uno al empezar y uno al cerrar), con sus líneas. */
export async function listProductCounts(db: DbExecutor, shiftId: string): Promise<ProductCount[]> {
  const counts = await db.getAllAsync<CountRow>(
    'SELECT id, shift_id, kind, created_at FROM product_counts WHERE shift_id = ? ORDER BY created_at',
    shiftId,
  );

  const result: ProductCount[] = [];
  for (const count of counts) {
    const lines = await db.getAllAsync<LineRow>(
      `SELECT product_id, product_name, base_unit, start_milli, sold_milli, other_milli,
              expected_milli, counted_milli
         FROM product_count_lines
        WHERE count_id = ?
        ORDER BY product_name COLLATE NOCASE`,
      count.id,
    );
    result.push({
      id: count.id,
      shiftId: count.shift_id,
      kind: count.kind as ProductCountKind,
      createdAt: count.created_at,
      lines: lines.map((line) => ({
        productId: line.product_id,
        productName: line.product_name,
        baseUnit: line.base_unit,
        startMilli: line.start_milli,
        soldMilli: line.sold_milli,
        otherMilli: line.other_milli,
        expectedMilli: line.expected_milli,
        countedMilli: line.counted_milli,
      })),
    });
  }
  return result;
}