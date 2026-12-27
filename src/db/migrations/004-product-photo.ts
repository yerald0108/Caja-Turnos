import type { Migration } from '@/db/client';

export const productPhoto: Migration = {
  version: 4,
  name: 'product-photo',
  up: async (db) => {
    await db.execAsync('ALTER TABLE products ADD COLUMN photo_uri TEXT;');
  },
};