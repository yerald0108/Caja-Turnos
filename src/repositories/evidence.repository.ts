import type { DbExecutor } from '@/db/client';
import type { TransferEvidenceEntry } from '@/domain/models/evidence';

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

type TransferRow = {
  sale_id: string;
  number: number;
  created_at: number;
  total: number;
  photo_uri: string | null;
};

/** Transferencias cobradas de un turno (sin las anuladas), con su evidencia si la tienen. */
export async function listTransferEvidenceOfShift(
  db: DbExecutor,
  shiftId: string,
): Promise<TransferEvidenceEntry[]> {
  const rows = await db.getAllAsync<TransferRow>(
    `SELECT s.id AS sale_id, s.number AS number, s.created_at AS created_at,
            s.total AS total, e.photo_uri AS photo_uri
       FROM sales s
       LEFT JOIN sale_evidences e ON e.sale_id = s.id
      WHERE s.shift_id = ? AND s.status = 'completed' AND s.payment_method = 'transfer'
      ORDER BY s.number`,
    shiftId,
  );
  return rows.map((row) => ({
    saleId: row.sale_id,
    number: row.number,
    createdAt: row.created_at,
    total: row.total,
    photoUri: row.photo_uri,
  }));
}