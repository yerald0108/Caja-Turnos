import type { Migration } from '@/db/client';

export const costInMilli: Migration = {
  version: 2,
  name: 'cost-in-milli',
  up: async (db) => {
    await db.execAsync(`
      ALTER TABLE sales RENAME COLUMN total_cost TO total_cost_milli;
      ALTER TABLE sale_items RENAME COLUMN line_cost TO line_cost_milli;
    `);
  },
};