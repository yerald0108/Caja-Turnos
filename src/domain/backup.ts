const SQLITE_HEADER = 'SQLite format 3\u0000';

/** Verdadero si los primeros bytes son los de un archivo SQLite. */
export function hasSqliteHeader(bytes: Uint8Array): boolean {
  if (bytes.length < SQLITE_HEADER.length) {
    return false;
  }
  for (let index = 0; index < SQLITE_HEADER.length; index += 1) {
    if (bytes[index] !== SQLITE_HEADER.charCodeAt(index)) {
      return false;
    }
  }
  return true;
}

/** Tablas que debe tener un respaldo de Caja Turnos. */
export const REQUIRED_TABLES = [
  'settings',
  'products',
  'presentations',
  'product_cost_history',
  'shifts',
  'shift_cash_counts',
  'sales',
  'sale_items',
  'stock_movements',
  'cash_movements',
  'held_sales',
] as const;

export function missingTables(found: readonly string[]): string[] {
  const present = new Set(found);
  return REQUIRED_TABLES.filter((table) => !present.has(table));
}

export type SchemaCheck = 'ok' | 'too-new' | 'invalid';

/** Compara la versión de la base de datos del archivo con la que entiende esta app. */
export function checkSchemaVersion(fileVersion: number, appVersion: number): SchemaCheck {
  if (!Number.isInteger(fileVersion) || fileVersion < 1) {
    return 'invalid';
  }
  return fileVersion > appVersion ? 'too-new' : 'ok';
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** caja-turnos-respaldo-20261225-0905.db */
export function backupFileName(ms: number): string {
  const date = new Date(ms);
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `caja-turnos-respaldo-${day}-${time}.db`;
}

const AUTO_PREFIX = 'auto-antes-de-importar-';

export function autoBackupFileName(ms: number): string {
  return `${AUTO_PREFIX}${ms}.db`;
}

/** Momento (en milisegundos) en que se hizo una copia automática, leído de su nombre. */
export function parseAutoBackupTime(fileName: string): number | null {
  const match = /^auto-antes-de-importar-(\d+)\.db$/.exec(fileName);
  if (!match || match[1] === undefined) {
    return null;
  }
  const value = Number(match[1]);
  return Number.isSafeInteger(value) ? value : null;
}