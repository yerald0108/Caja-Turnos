import type { Migration } from '@/db/client';

export const saleEvidence: Migration = {
  version: 5,
  name: 'sale-evidence',
  up: async (db) => {
    await db.execAsync(`
      CREATE TABLE sale_evidences (
        id         TEXT PRIMARY KEY NOT NULL,
        sale_id    TEXT NOT NULL UNIQUE REFERENCES sales (id),
        photo_uri  TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
  },
};