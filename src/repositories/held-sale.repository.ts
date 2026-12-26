import type { DbExecutor } from '@/db/client';

export type HeldSaleRow = {
  id: string;
  payload: string;
  created_at: number;
  updated_at: number;
};

export async function listHeldSaleRows(db: DbExecutor): Promise<HeldSaleRow[]> {
  return db.getAllAsync<HeldSaleRow>(
    'SELECT id, payload, created_at, updated_at FROM held_sales ORDER BY created_at',
  );
}

export async function upsertHeldSale(
  db: DbExecutor,
  row: { id: string; payload: string; now: number },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO held_sales (id, payload, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    row.id,
    row.payload,
    row.now,
    row.now,
  );
}

export async function deleteHeldSaleRow(db: DbExecutor, id: string): Promise<void> {
  await db.runAsync('DELETE FROM held_sales WHERE id = ?', id);
}