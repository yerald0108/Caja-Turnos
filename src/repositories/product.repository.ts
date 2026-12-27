import type { DbExecutor } from '@/db/client';
import type { Product, ProductWithStock } from '@/domain/models/product';

type ProductRow = {
  id: string;
  name: string;
  category: string | null;
  base_unit: string;
  cost_per_base_milli: number;
  min_stock_milli: number;
  photo_uri: string | null;
  is_active: number;
  created_at: number;
  updated_at: number;
};

type ProductStockRow = ProductRow & { stock_milli: number };

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    baseUnit: row.base_unit,
    costPerBaseMilli: row.cost_per_base_milli,
    minStockMilli: row.min_stock_milli,
    photoUri: row.photo_uri,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toProductWithStock(row: ProductStockRow): ProductWithStock {
  return { ...toProduct(row), stockMilli: row.stock_milli };
}

export async function listActiveProducts(db: DbExecutor): Promise<ProductWithStock[]> {
  const rows = await db.getAllAsync<ProductStockRow>(
    `SELECT p.*, s.stock_milli
       FROM products p
       JOIN product_stock s ON s.product_id = p.id
      WHERE p.is_active = 1
      ORDER BY p.name COLLATE NOCASE`,
  );
  return rows.map(toProductWithStock);
}

export async function getProductById(
  db: DbExecutor,
  id: string,
): Promise<ProductWithStock | null> {
  const row = await db.getFirstAsync<ProductStockRow>(
    `SELECT p.*, s.stock_milli
       FROM products p
       JOIN product_stock s ON s.product_id = p.id
      WHERE p.id = ?`,
    id,
  );
  return row ? toProductWithStock(row) : null;
}

/** Id de otro producto activo con el mismo nombre (sin importar mayúsculas), si existe. */
export async function findActiveProductIdByName(
  db: DbExecutor,
  name: string,
  excludeId: string | null,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM products
      WHERE is_active = 1 AND name = ? COLLATE NOCASE AND id <> ?
      LIMIT 1`,
    name,
    excludeId ?? '',
  );
  return row?.id ?? null;
}

export async function listActiveCategoryNames(db: DbExecutor): Promise<string[]> {
  const rows = await db.getAllAsync<{ category: string }>(
    `SELECT DISTINCT category FROM products
      WHERE is_active = 1 AND category IS NOT NULL AND category <> ''`,
  );
  return rows.map((row) => row.category);
}

export type NewProductRow = {
  id: string;
  name: string;
  category: string | null;
  baseUnit: string;
  costPerBaseMilli: number;
  minStockMilli: number;
  photoUri: string | null;
  now: number;
};

export async function insertProduct(db: DbExecutor, product: NewProductRow): Promise<void> {
  await db.runAsync(
    `INSERT INTO products
       (id, name, category, base_unit, cost_per_base_milli, min_stock_milli, photo_uri,
        is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    product.id,
    product.name,
    product.category,
    product.baseUnit,
    product.costPerBaseMilli,
    product.minStockMilli,
    product.photoUri,
    product.now,
    product.now,
  );
}

export type ProductUpdate = {
  id: string;
  name: string;
  category: string | null;
  costPerBaseMilli: number;
  minStockMilli: number;
  photoUri: string | null;
  now: number;
};

/** La unidad base no se modifica nunca después de crear el producto. */
export async function updateProductFields(db: DbExecutor, update: ProductUpdate): Promise<void> {
  await db.runAsync(
    `UPDATE products
        SET name = ?, category = ?, cost_per_base_milli = ?, min_stock_milli = ?,
            photo_uri = ?, updated_at = ?
      WHERE id = ?`,
    update.name,
    update.category,
    update.costPerBaseMilli,
    update.minStockMilli,
    update.photoUri,
    update.now,
    update.id,
  );
}

export async function updateProductCostRow(
  db: DbExecutor,
  update: { id: string; costPerBaseMilli: number; now: number },
): Promise<void> {
  await db.runAsync(
    'UPDATE products SET cost_per_base_milli = ?, updated_at = ? WHERE id = ?',
    update.costPerBaseMilli,
    update.now,
    update.id,
  );
}

export async function archiveProductRow(db: DbExecutor, id: string, now: number): Promise<void> {
  await db.runAsync('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?', now, id);
}

export async function insertCostHistory(
  db: DbExecutor,
  entry: { id: string; productId: string; costPerBaseMilli: number; changedAt: number },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO product_cost_history (id, product_id, cost_per_base_milli, changed_at)
     VALUES (?, ?, ?, ?)`,
    entry.id,
    entry.productId,
    entry.costPerBaseMilli,
    entry.changedAt,
  );
}

export async function getProductStockMilli(db: DbExecutor, productId: string): Promise<number> {
  const row = await db.getFirstAsync<{ stock_milli: number }>(
    'SELECT stock_milli FROM product_stock WHERE product_id = ?',
    productId,
  );
  return row?.stock_milli ?? 0;
}