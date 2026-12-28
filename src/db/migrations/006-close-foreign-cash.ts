import type { Migration } from '@/db/client';

export const closeForeignCash: Migration = {
  version: 6,
  name: 'close-foreign-cash',
  up: async (db) => {
    await db.execAsync(`
      ALTER TABLE shifts ADD COLUMN usd_amount INTEGER NOT NULL DEFAULT 0 CHECK (usd_amount >= 0);
      ALTER TABLE shifts ADD COLUMN usd_rate INTEGER NOT NULL DEFAULT 0 CHECK (usd_rate >= 0);
      ALTER TABLE shifts ADD COLUMN eur_amount INTEGER NOT NULL DEFAULT 0 CHECK (eur_amount >= 0);
      ALTER TABLE shifts ADD COLUMN eur_rate INTEGER NOT NULL DEFAULT 0 CHECK (eur_rate >= 0);
      ALTER TABLE shifts ADD COLUMN counted_transfers INTEGER;
    `);
  },
};