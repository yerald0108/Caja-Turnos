import type { Migration } from '@/db/client';

export const productCounts: Migration = {
  version: 7,
  name: 'product-counts',
  up: async (db) => {
    await db.execAsync(`
      CREATE TABLE product_counts (
        id         TEXT PRIMARY KEY NOT NULL,
        shift_id   TEXT NOT NULL REFERENCES shifts (id),
        kind       TEXT NOT NULL CHECK (kind IN ('opening', 'closing')),
        created_at INTEGER NOT NULL,
        UNIQUE (shift_id, kind)
      );

      CREATE TABLE product_count_lines (
        id             TEXT PRIMARY KEY NOT NULL,
        count_id       TEXT NOT NULL REFERENCES product_counts (id),
        product_id     TEXT NOT NULL REFERENCES products (id),
        product_name   TEXT NOT NULL,
        base_unit      TEXT NOT NULL,
        start_milli    INTEGER NOT NULL,
        sold_milli     INTEGER NOT NULL,
        other_milli    INTEGER NOT NULL,
        expected_milli INTEGER NOT NULL,
        counted_milli  INTEGER CHECK (counted_milli IS NULL OR counted_milli >= 0)
      );
      CREATE INDEX ix_count_lines_count ON product_count_lines (count_id);
    `);
  },
};