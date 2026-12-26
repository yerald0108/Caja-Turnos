import { SETTING_KEYS } from '@/constants/app';
import { parseStockPolicy, type StockPolicy } from '@/constants/stock-policy';
import { getDb } from '@/db/client';
import { parseFlag, serializeFlag } from '@/domain/preferences';
import { getSetting, setSetting } from '@/repositories/settings.repository';

export async function loadStockPolicy(): Promise<StockPolicy> {
  const db = await getDb();
  return parseStockPolicy(await getSetting(db, SETTING_KEYS.stockPolicy));
}

export async function saveStockPolicy(policy: StockPolicy): Promise<void> {
  const db = await getDb();
  await setSetting(db, SETTING_KEYS.stockPolicy, policy);
}

/** Las vibraciones vienen activadas hasta que el usuario las apague. */
export async function loadVibrationEnabled(): Promise<boolean> {
  const db = await getDb();
  return parseFlag(await getSetting(db, SETTING_KEYS.vibrationEnabled), true);
}

export async function saveVibrationEnabled(enabled: boolean): Promise<void> {
  const db = await getDb();
  await setSetting(db, SETTING_KEYS.vibrationEnabled, serializeFlag(enabled));
}

/** Versión actual del esquema de la base de datos de este teléfono. */
export async function getSchemaVersion(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}