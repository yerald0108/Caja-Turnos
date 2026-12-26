import type { DbExecutor } from '@/db/client';
import type { Presentation } from '@/domain/models/presentation';

type PresentationRow = {
  id: string;
  product_id: string;
  name: string;
  base_quantity_milli: number;
  price: number;
  sort_order: number;
  is_active: number;
};

function toPresentation(row: PresentationRow): Presentation {
  return {
    id: row.id,
    productId: row.product_id,
    name: row.name,
    baseQuantityMilli: row.base_quantity_milli,
    price: row.price,
    sortOrder: row.sort_order,
    isActive: row.is_active === 1,
  };
}

const COLUMNS = 'id, product_id, name, base_quantity_milli, price, sort_order, is_active';

export async function listActivePresentations(db: DbExecutor): Promise<Presentation[]> {
  const rows = await db.getAllAsync<PresentationRow>(
    `SELECT ${COLUMNS} FROM presentations WHERE is_active = 1 ORDER BY product_id, sort_order`,
  );
  return rows.map(toPresentation);
}

export async function listPresentationsOfProduct(
  db: DbExecutor,
  productId: string,
): Promise<Presentation[]> {
  const rows = await db.getAllAsync<PresentationRow>(
    `SELECT ${COLUMNS} FROM presentations
      WHERE product_id = ? AND is_active = 1
      ORDER BY sort_order`,
    productId,
  );
  return rows.map(toPresentation);
}

export type NewPresentationRow = {
  id: string;
  productId: string;
  name: string;
  baseQuantityMilli: number;
  price: number;
  sortOrder: number;
  now: number;
};

export async function insertPresentation(
  db: DbExecutor,
  presentation: NewPresentationRow,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO presentations
       (id, product_id, name, base_quantity_milli, price, sort_order, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    presentation.id,
    presentation.productId,
    presentation.name,
    presentation.baseQuantityMilli,
    presentation.price,
    presentation.sortOrder,
    presentation.now,
    presentation.now,
  );
}

export type PresentationUpdate = {
  id: string;
  name: string;
  baseQuantityMilli: number;
  price: number;
  sortOrder: number;
  now: number;
};

export async function updatePresentation(
  db: DbExecutor,
  update: PresentationUpdate,
): Promise<void> {
  await db.runAsync(
    `UPDATE presentations
        SET name = ?, base_quantity_milli = ?, price = ?, sort_order = ?, updated_at = ?
      WHERE id = ?`,
    update.name,
    update.baseQuantityMilli,
    update.price,
    update.sortOrder,
    update.now,
    update.id,
  );
}

export async function deactivatePresentation(
  db: DbExecutor,
  id: string,
  now: number,
): Promise<void> {
  await db.runAsync('UPDATE presentations SET is_active = 0, updated_at = ? WHERE id = ?', now, id);
}

export type PresentationSource = {
  presentationId: string;
  presentationName: string;
  baseQuantityMilli: number;
  price: number;
  presentationActive: boolean;
  productId: string;
  productName: string;
  baseUnit: string;
  costPerBaseMilli: number;
  productActive: boolean;
};

type PresentationSourceRow = {
  presentation_id: string;
  presentation_name: string;
  base_quantity_milli: number;
  price: number;
  presentation_active: number;
  product_id: string;
  product_name: string;
  base_unit: string;
  cost_per_base_milli: number;
  product_active: number;
};

/** Presentación junto con los datos de su producto, tal como están ahora en la base de datos. */
export async function getPresentationSource(
  db: DbExecutor,
  presentationId: string,
): Promise<PresentationSource | null> {
  const row = await db.getFirstAsync<PresentationSourceRow>(
    `SELECT pr.id AS presentation_id,
            pr.name AS presentation_name,
            pr.base_quantity_milli,
            pr.price,
            pr.is_active AS presentation_active,
            p.id AS product_id,
            p.name AS product_name,
            p.base_unit,
            p.cost_per_base_milli,
            p.is_active AS product_active
       FROM presentations pr
       JOIN products p ON p.id = pr.product_id
      WHERE pr.id = ?`,
    presentationId,
  );
  if (!row) {
    return null;
  }
  return {
    presentationId: row.presentation_id,
    presentationName: row.presentation_name,
    baseQuantityMilli: row.base_quantity_milli,
    price: row.price,
    presentationActive: row.presentation_active === 1,
    productId: row.product_id,
    productName: row.product_name,
    baseUnit: row.base_unit,
    costPerBaseMilli: row.cost_per_base_milli,
    productActive: row.product_active === 1,
  };
}