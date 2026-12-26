import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as SQLite from 'expo-sqlite';
import { SETTING_KEYS } from '@/constants/app';
import { getDb } from '@/db/client';
import { migrate } from '@/db/migrate';
import { LATEST_SCHEMA_VERSION } from '@/db/migrations';
import {
  autoBackupFileName,
  backupFileName,
  checkSchemaVersion,
  hasSqliteHeader,
  missingTables,
  parseAutoBackupTime,
} from '@/domain/backup';
import { nowMs } from '@/lib/date';
import { getSetting, setSetting } from '@/repositories/settings.repository';

const MIME_TYPE = 'application/octet-stream';
const AUTO_BACKUPS_TO_KEEP = 3;

export type BackupInspection = {
  fileName: string;
  bytes: Uint8Array;
  schemaVersion: number;
  products: number;
  sales: number;
  shifts: number;
};

async function shareFile(file: File, dialogTitle: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Este teléfono no permite compartir archivos desde la app.');
  }
  await Sharing.shareAsync(file.uri, { mimeType: MIME_TYPE, dialogTitle });
}

async function countRows(db: SQLite.SQLiteDatabase, sql: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(sql);
  return row?.n ?? 0;
}

/** Copia completa de la base de datos como bytes, lista para guardar en un archivo. */
async function serializeMain(): Promise<Uint8Array> {
  const db = await getDb();
  // Pasa lo pendiente del registro de escritura al archivo principal antes de copiar.
  await db.execAsync('PRAGMA wal_checkpoint(TRUNCATE);');
  return db.serializeAsync();
}

function writeFile(file: File, bytes: Uint8Array): Promise<void> {
  if (file.exists) {
    file.delete();
  }
  file.create();
  return Promise.resolve(file.write(bytes));
}

export async function loadLastBackupAt(): Promise<number | null> {
  const db = await getDb();
  const value = await getSetting(db, SETTING_KEYS.lastBackupAt);
  const parsed = value === null ? NaN : Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/** Crea el archivo de respaldo y abre el menú de compartir del teléfono. */
export async function exportBackup(): Promise<void> {
  const now = nowMs();
  const bytes = await serializeMain();

  const file = new File(Paths.cache, backupFileName(now));
  await writeFile(file, bytes);
  await shareFile(file, 'Enviar respaldo de Caja Turnos');

  const db = await getDb();
  await setSetting(db, SETTING_KEYS.lastBackupAt, String(now));
}

/**
 * Deja que el usuario elija un archivo y lo revisa sin tocar los datos actuales.
 * Devuelve null si canceló. Lanza un error con un mensaje claro si el archivo no sirve.
 */
export async function pickBackup(): Promise<BackupInspection | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) {
    return null;
  }

  const bytes = await new File(asset.uri).bytes();
  if (!hasSqliteHeader(bytes)) {
    throw new Error('El archivo elegido no es un respaldo de Caja Turnos.');
  }

  const candidate = await SQLite.deserializeDatabaseAsync(bytes);
  try {
    const verdictRows = await candidate.getAllAsync<Record<string, unknown>>('PRAGMA quick_check');
    const firstRow = verdictRows[0];
    if (!firstRow || Object.values(firstRow)[0] !== 'ok') {
      throw new Error('El archivo está dañado y no se puede importar.');
    }

    const tables = await candidate.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    if (missingTables(tables.map((table) => table.name)).length > 0) {
      throw new Error('El archivo no es un respaldo de Caja Turnos.');
    }

    const versionRow = await candidate.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version',
    );
    const schemaVersion = versionRow?.user_version ?? 0;
    const check = checkSchemaVersion(schemaVersion, LATEST_SCHEMA_VERSION);
    if (check === 'too-new') {
      throw new Error(
        'El respaldo viene de una versión más nueva de la app. Actualiza la app en este teléfono.',
      );
    }
    if (check === 'invalid') {
      throw new Error('El archivo no es un respaldo válido de Caja Turnos.');
    }

    return {
      fileName: asset.name,
      bytes,
      schemaVersion,
      products: await countRows(candidate, 'SELECT COUNT(*) AS n FROM products WHERE is_active = 1'),
      sales: await countRows(candidate, 'SELECT COUNT(*) AS n FROM sales'),
      shifts: await countRows(candidate, 'SELECT COUNT(*) AS n FROM shifts'),
    };
  } finally {
    await candidate.closeAsync();
  }
}

function autoBackupsDirectory(): Directory {
  const directory = new Directory(Paths.document, 'backups');
  if (!directory.exists) {
    directory.create();
  }
  return directory;
}

function listAutoBackups(): { file: File; at: number }[] {
  const found: { file: File; at: number }[] = [];
  for (const item of autoBackupsDirectory().list()) {
    if (item instanceof File) {
      const at = parseAutoBackupTime(item.name);
      if (at !== null) {
        found.push({ file: item, at });
      }
    }
  }
  return found.sort((a, b) => b.at - a.at);
}

/** Momento de la copia automática más reciente, o null si no hay ninguna. */
export function latestAutoBackupTime(): number | null {
  try {
    return listAutoBackups()[0]?.at ?? null;
  } catch {
    return null;
  }
}

export async function shareLatestAutoBackup(): Promise<void> {
  const latest = listAutoBackups()[0];
  if (!latest) {
    throw new Error('Todavía no hay una copia automática.');
  }
  await shareFile(latest.file, 'Enviar copia anterior de Caja Turnos');
}

async function saveAutoBackup(): Promise<void> {
  const bytes = await serializeMain();
  const file = new File(autoBackupsDirectory(), autoBackupFileName(nowMs()));
  await writeFile(file, bytes);

  for (const old of listAutoBackups().slice(AUTO_BACKUPS_TO_KEEP)) {
    old.file.delete();
  }
}

/**
 * Reemplaza todos los datos de este teléfono por los del respaldo.
 * Antes guarda una copia automática de lo que había.
 */
export async function importBackup(inspection: BackupInspection): Promise<void> {
  await saveAutoBackup();

  const main = await getDb();
  const source = await SQLite.deserializeDatabaseAsync(inspection.bytes);
  try {
    await SQLite.backupDatabaseAsync({ sourceDatabase: source, destDatabase: main });
  } finally {
    await source.closeAsync();
  }

  // Si el respaldo era de una versión anterior, se le aplican las migraciones que falten.
  await migrate(main);
}