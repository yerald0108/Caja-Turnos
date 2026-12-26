import type { SettingKey } from '@/constants/app';
import type { DbExecutor } from '@/db/client';

export async function getSetting(db: DbExecutor, key: SettingKey): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setSetting(
  db: DbExecutor,
  key: SettingKey,
  value: string,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    value,
  );
}

export async function deleteSetting(db: DbExecutor, key: SettingKey): Promise<void> {
  await db.runAsync('DELETE FROM settings WHERE key = ?', key);
}