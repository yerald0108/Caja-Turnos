import type { Migration } from '@/db/client';

const SCHEMA = `
CREATE TABLE settings (
  key   TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE products (
  id                  TEXT PRIMARY KEY NOT NULL,
  name                TEXT NOT NULL,
  category            TEXT,
  base_unit           TEXT NOT NULL,
  cost_per_base_milli INTEGER NOT NULL DEFAULT 0 CHECK (cost_per_base_milli >= 0),
  is_active           INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL
);
CREATE UNIQUE INDEX ux_products_active_name
  ON products (name COLLATE NOCASE) WHERE is_active = 1;

CREATE TABLE presentations (
  id                  TEXT PRIMARY KEY NOT NULL,
  product_id          TEXT NOT NULL REFERENCES products (id),
  name                TEXT NOT NULL,
  base_quantity_milli INTEGER NOT NULL CHECK (base_quantity_milli > 0),
  price               INTEGER NOT NULL CHECK (price >= 0),
  sort_order          INTEGER NOT NULL DEFAULT 0,
  is_active           INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at          INTEGER NOT NULL,
  updated_at          INTEGER NOT NULL
);
CREATE INDEX ix_presentations_product ON presentations (product_id);

CREATE TABLE product_cost_history (
  id                  TEXT PRIMARY KEY NOT NULL,
  product_id          TEXT NOT NULL REFERENCES products (id),
  cost_per_base_milli INTEGER NOT NULL CHECK (cost_per_base_milli >= 0),
  changed_at          INTEGER NOT NULL
);
CREATE INDEX ix_cost_history_product ON product_cost_history (product_id, changed_at);

CREATE TABLE shifts (
  id                    TEXT PRIMARY KEY NOT NULL,
  status                TEXT NOT NULL CHECK (status IN ('open', 'closed')),
  opened_at             INTEGER NOT NULL,
  closed_at             INTEGER,
  opening_cash          INTEGER NOT NULL CHECK (opening_cash >= 0),
  previous_closing_cash INTEGER,
  expected_cash         INTEGER,
  counted_cash          INTEGER,
  cash_difference       INTEGER,
  note                  TEXT
);
CREATE UNIQUE INDEX ux_shifts_single_open ON shifts (status) WHERE status = 'open';

CREATE TABLE shift_cash_counts (
  shift_id     TEXT NOT NULL REFERENCES shifts (id),
  kind         TEXT NOT NULL CHECK (kind IN ('opening', 'closing')),
  denomination INTEGER NOT NULL CHECK (denomination > 0),
  quantity     INTEGER NOT NULL CHECK (quantity >= 0),
  PRIMARY KEY (shift_id, kind, denomination)
);

CREATE TABLE sales (
  id               TEXT PRIMARY KEY NOT NULL,
  shift_id         TEXT NOT NULL REFERENCES shifts (id),
  number           INTEGER NOT NULL,
  status           TEXT NOT NULL CHECK (status IN ('completed', 'voided')),
  payment_method   TEXT NOT NULL CHECK (payment_method IN ('cash', 'transfer')),
  total            INTEGER NOT NULL CHECK (total >= 0),
  total_cost       INTEGER NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  cash_received    INTEGER,
  change_given     INTEGER,
  created_at       INTEGER NOT NULL,
  voided_at        INTEGER,
  void_reason      TEXT,
  replaces_sale_id TEXT REFERENCES sales (id),
  UNIQUE (shift_id, number),
  CHECK (cash_received IS NULL OR cash_received >= total)
);
CREATE INDEX ix_sales_shift ON sales (shift_id, created_at);

CREATE TABLE sale_items (
  id                  TEXT PRIMARY KEY NOT NULL,
  sale_id             TEXT NOT NULL REFERENCES sales (id),
  product_id          TEXT NOT NULL REFERENCES products (id),
  presentation_id     TEXT NOT NULL REFERENCES presentations (id),
  product_name        TEXT NOT NULL,
  presentation_name   TEXT NOT NULL,
  quantity_milli      INTEGER NOT NULL CHECK (quantity_milli > 0),
  base_quantity_milli INTEGER NOT NULL CHECK (base_quantity_milli > 0),
  unit_price          INTEGER NOT NULL CHECK (unit_price >= 0),
  cost_per_base_milli INTEGER NOT NULL CHECK (cost_per_base_milli >= 0),
  line_total          INTEGER NOT NULL CHECK (line_total >= 0),
  line_cost           INTEGER NOT NULL CHECK (line_cost >= 0)
);
CREATE INDEX ix_sale_items_sale ON sale_items (sale_id);
CREATE INDEX ix_sale_items_product ON sale_items (product_id);

CREATE TABLE stock_movements (
  id                  TEXT PRIMARY KEY NOT NULL,
  product_id          TEXT NOT NULL REFERENCES products (id),
  type                TEXT NOT NULL CHECK (type IN (
    'initial', 'purchase', 'manual_in', 'manual_out',
    'sale', 'sale_void', 'waste', 'adjustment'
  )),
  quantity_milli      INTEGER NOT NULL CHECK (quantity_milli <> 0),
  cost_per_base_milli INTEGER NOT NULL DEFAULT 0 CHECK (cost_per_base_milli >= 0),
  reason              TEXT,
  note                TEXT,
  sale_id             TEXT REFERENCES sales (id),
  shift_id            TEXT REFERENCES shifts (id),
  created_at          INTEGER NOT NULL
);
CREATE INDEX ix_stock_movements_product ON stock_movements (product_id, created_at);
CREATE INDEX ix_stock_movements_shift ON stock_movements (shift_id);

CREATE TABLE cash_movements (
  id         TEXT PRIMARY KEY NOT NULL,
  shift_id   TEXT NOT NULL REFERENCES shifts (id),
  direction  TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  category   TEXT NOT NULL CHECK (category IN (
    'supplier', 'withdrawal', 'change', 'expense', 'other'
  )),
  amount     INTEGER NOT NULL CHECK (amount > 0),
  note       TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX ix_cash_movements_shift ON cash_movements (shift_id);

CREATE TABLE held_sales (
  id         TEXT PRIMARY KEY NOT NULL,
  payload    TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE VIEW product_stock AS
SELECT p.id AS product_id,
       COALESCE(SUM(m.quantity_milli), 0) AS stock_milli
FROM products p
LEFT JOIN stock_movements m ON m.product_id = p.id
GROUP BY p.id;
`;

export const initialSchema: Migration = {
  version: 1,
  name: 'initial-schema',
  up: async (db) => {
    await db.execAsync(SCHEMA);
  },
};