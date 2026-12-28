import { reloadAppAsync } from 'expo';

/** Reinicia la app con el mismo código que ya está corriendo. Funciona también en el APK. */
export function restartApp(reason: string): Promise<void> {
  return reloadAppAsync(reason);
}