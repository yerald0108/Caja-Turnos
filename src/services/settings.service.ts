import { SETTING_KEYS } from '@/constants/app';
import { parseStockPolicy, type StockPolicy } from '@/constants/stock-policy';
import { getDb } from '@/db/client';
import { parseFlag, serializeFlag } from '@/domain/preferences';
import { deleteSetting, getSetting, setSetting } from '@/repositories/settings.repository';

export type TransferDetails = {
  /** Solo dígitos. Vacío si no está configurado. */
  card: string;
  /** Solo dígitos. Vacío si no está configurado. */
  phone: string;
};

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

export async function loadTransferDetails(): Promise<TransferDetails> {
  const db = await getDb();
  const [card, phone] = await Promise.all([
    getSetting(db, SETTING_KEYS.transferCard),
    getSetting(db, SETTING_KEYS.transferPhone),
  ]);
  return { card: card ?? '', phone: phone ?? '' };
}

/** Guarda los datos de transferencia. Un valor vacío borra el ajuste. */
export async function saveTransferDetails(details: TransferDetails): Promise<void> {
  const db = await getDb();
  const entries = [
    [SETTING_KEYS.transferCard, details.card],
    [SETTING_KEYS.transferPhone, details.phone],
  ] as const;

  for (const [key, value] of entries) {
    if (value === '') {
      await deleteSetting(db, key);
    } else {
      await setSetting(db, key, value);
    }
  }
}

/** Versión actual del esquema de la base de datos de este teléfono. */
export async function getSchemaVersion(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}