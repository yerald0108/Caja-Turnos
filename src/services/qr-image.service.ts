import * as ImagePicker from 'expo-image-picker';
import { SETTING_KEYS } from '@/constants/app';
import { getDb } from '@/db/client';
import {
  deleteSetting,
  getSetting,
  setSetting,
} from '@/repositories/settings.repository';

/** Tamaño máximo del texto base64 de la imagen: unos 2 MB de foto. */
const MAX_BASE64_LENGTH = 3_000_000;

/** Foto del QR de transferencia como "data URI", o null si aún no se ha configurado. */
export async function getQrImageUri(): Promise<string | null> {
  const db = await getDb();
  return getSetting(db, SETTING_KEYS.qrImageUri);
}

/**
 * Abre la galería para elegir la foto del QR y la guarda dentro de la base de datos.
 * Devuelve la imagen guardada, o null si el usuario canceló.
 */
export async function chooseQrImage(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.9,
    base64: true,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset?.base64) {
    throw new Error('No se pudo leer la imagen. Elige otra foto.');
  }
  if (asset.base64.length > MAX_BASE64_LENGTH) {
    throw new Error('La imagen es muy pesada. Elige una captura del QR más pequeña.');
  }

  const dataUri = `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
  const db = await getDb();
  await setSetting(db, SETTING_KEYS.qrImageUri, dataUri);
  return dataUri;
}

export async function clearQrImage(): Promise<void> {
  const db = await getDb();
  await deleteSetting(db, SETTING_KEYS.qrImageUri);
}