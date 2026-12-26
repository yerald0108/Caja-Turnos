import type { Migration } from '@/db/client';
import { initialSchema } from './001-initial-schema';
import { costInMilli } from './002-cost-in-milli';
import { minStock } from './003-min-stock';

export const migrations: Migration[] = [initialSchema, costInMilli, minStock];

/** Versión más nueva de la base de datos que entiende esta app. */
export const LATEST_SCHEMA_VERSION = Math.max(...migrations.map((migration) => migration.version));