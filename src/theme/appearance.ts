import Storage from 'expo-sqlite/kv-store';
import { Appearance } from 'react-native';
import {
  DEFAULT_THEME_MODE,
  parseThemeMode,
  resolveScheme,
  type ColorScheme,
  type ThemeMode,
} from '@/domain/appearance';

const STORAGE_KEY = 'theme_mode';

function readSavedMode(): ThemeMode {
  try {
    return parseThemeMode(Storage.getItemSync(STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

/** Lo que se le pide al sistema: un tema fijo, o "unspecified" para seguir al teléfono. */
function nativeOverride(mode: ThemeMode): 'light' | 'dark' | 'unspecified' {
  return mode === 'system' ? 'unspecified' : mode;
}

/** Tema elegido por el usuario. Se lee una sola vez, al arrancar la app. */
export const themeMode: ThemeMode = readSavedMode();

/** Tema que realmente se dibuja en esta sesión. */
export const colorScheme: ColorScheme = resolveScheme(themeMode, Appearance.getColorScheme());

export const isDark = colorScheme === 'dark';

/** Hace que los elementos del sistema (teclado, menús) usen el mismo tema que la app. */
export function applyNativeScheme(): void {
  Appearance.setColorScheme(nativeOverride(themeMode));
}

/** Guarda el tema elegido. Se aplica al reiniciar la app. */
export function persistThemeMode(mode: ThemeMode): void {
  Storage.setItemSync(STORAGE_KEY, mode);
  Appearance.setColorScheme(nativeOverride(mode));
}