import type { Migration } from '@/db/client';
import { initialSchema } from './001-initial-schema';
import { costInMilli } from './002-cost-in-milli';
import { minStock } from './003-min-stock';
import { productPhoto } from './004-product-photo';
import { saleEvidence } from './005-sale-evidence';
import { closeForeignCash } from './006-close-foreign-cash';

export const migrations: Migration[] = [
  initialSchema,
  costInMilli,
  minStock,
  productPhoto,
  saleEvidence,
  closeForeignCash,
];

/** Versión más nueva de la base de datos que entiende esta app. */
export const LATEST_SCHEMA_VERSION = Math.max(...migrations.map((migration) => migration.version));