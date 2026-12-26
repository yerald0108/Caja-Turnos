import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME } from '@/constants/app';

/** Lo mínimo que necesitan los repositorios. La conexión y las transacciones lo cumplen. */
export type DbExecutor = Pick<
  SQLite.SQLiteDatabase,
  'execAsync' | 'runAsync' | 'getAllAsync' | 'getFirstAsync'
>;

export type Migration = {
  version: number;
  name: string;
  up: (db: DbExecutor) => Promise<void>;
};

let connection: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndConfigure(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return db;
}

/** Conexión única a la base de datos, creada la primera vez que se pide. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!connection) {
    connection = openAndConfigure().catch((error: unknown) => {
      connection = null;
      throw error;
    });
  }
  return connection;
}

/**
 * Ejecuta varias operaciones como una sola unidad: o se guardan todas o ninguna.
 * Dentro de `task` usa solo el parámetro `tx`, nunca `getDb()`.
 */
export async function runInTransaction<T>(
  task: (tx: DbExecutor) => Promise<T>,
): Promise<T> {
  const db = await getDb();
  let result!: T;
  await db.withExclusiveTransactionAsync(async (tx) => {
    result = await task(tx);
  });
  return result;
}