export const APP_NAME = 'Caja Turnos';
export const CURRENCY_CODE = 'CUP';
export const DATABASE_NAME = 'caja-turnos.db';

export const SETTING_KEYS = {
  /** Imagen del QR de transferencia, guardada como "data URI" para que viaje en el respaldo. */
  qrImageUri: 'qr_image_uri',
  stockPolicy: 'stock_policy',
  lastBackupAt: 'last_backup_at',
  vibrationEnabled: 'vibration_enabled',
  /** Número de tarjeta para transferencias, solo dígitos. */
  transferCard: 'transfer_card',
  /** Móvil a confirmar en las transferencias, solo dígitos. */
  transferPhone: 'transfer_phone',
} as const;

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];