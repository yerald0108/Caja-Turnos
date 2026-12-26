import type { Migration } from '@/db/client';

export const minStock: Migration = {
  version: 3,
  name: 'min-stock',
  up: async (db) => {
    await db.execAsync(`
      ALTER TABLE products
        ADD COLUMN min_stock_milli INTEGER NOT NULL DEFAULT 0 CHECK (min_stock_milli >= 0);
    `);
  },
};