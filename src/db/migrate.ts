import type { SQLiteDatabase } from 'expo-sqlite';
import { getDb } from './client';
import { migrations } from './migrations';

async function readVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const ordered = [...migrations].sort((a, b) => a.version - b.version);
  const latest = ordered[ordered.length - 1]?.version ?? 0;
  const current = await readVersion(db);

  if (current > latest) {
    throw new Error(
      `La base de datos es de una versión más nueva (${current}) que esta app (${latest}). Actualiza la app.`,
    );
  }

  for (const migration of ordered) {
    if (migration.version <= current) {
      continue;
    }
    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }
}

let initialization: Promise<void> | null = null;

/** Abre la base de datos y aplica las migraciones pendientes. Se puede llamar varias veces. */
export function initDatabase(): Promise<void> {
  if (!initialization) {
    initialization = (async () => {
      const db = await getDb();
      await migrate(db);
    })().catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }
  return initialization;
}