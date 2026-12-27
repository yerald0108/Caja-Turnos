import type { DbExecutor } from '@/db/client';

/** Guarda la evidencia de una venta. Si ya tenía una, la reemplaza. */
export async function upsertEvidence(
  db: DbExecutor,
  row: { id: string; saleId: string; photoUri: string; now: number },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO sale_evidences (id, sale_id, photo_uri, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(sale_id) DO UPDATE
       SET photo_uri = excluded.photo_uri, created_at = excluded.created_at`,
    row.id,
    row.saleId,
    row.photoUri,
    row.now,
  );
}

export async function getEvidenceUri(db: DbExecutor, saleId: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ photo_uri: string }>(
    'SELECT photo_uri FROM sale_evidences WHERE sale_id = ?',
    saleId,
  );
  return row?.photo_uri ?? null;
}