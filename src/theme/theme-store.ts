import Storage from 'expo-sqlite/kv-store';
import { Appearance } from 'react-native';
import { create } from 'zustand';
import {
  DEFAULT_THEME_MODE,
  parseThemeMode,
  resolveScheme,
  type ColorScheme,
  type ThemeMode,
} from '@/domain/appearance';

const STORAGE_KEY = 'theme_mode';

function toScheme(value: string | null | undefined): ColorScheme {
  return value === 'dark' ? 'dark' : 'light';
}

function readSavedMode(): ThemeMode {
  try {
    return parseThemeMode(Storage.getItemSync(STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

/** Pide al sistema el mismo tema que la app, para que el teclado y los menús coincidan. */
function applyNativeScheme(mode: ThemeMode): void {
  Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
}

const savedMode = readSavedMode();
// Se lee antes de aplicar un tema fijo, para conocer el del teléfono.
const detectedSystem = toScheme(Appearance.getColorScheme());
applyNativeScheme(savedMode);

/** Tema con el que abre la app. Lo usa el atajo de compatibilidad de `colors`. */
export const initialScheme: ColorScheme = resolveScheme(savedMode, detectedSystem);

type ThemeStore = {
  /** Lo que eligió el usuario: automático, claro u oscuro. */
  mode: ThemeMode;
  /** El tema del teléfono. Se mantiene al día mientras el modo es automático. */
  systemScheme: ColorScheme;
  setMode: (mode: ThemeMode) => void;
};

export const useThemeStore = create<ThemeStore>()((set) => ({
  mode: savedMode,
  systemScheme: detectedSystem,

  setMode: (mode) => {
    try {
      Storage.setItemSync(STORAGE_KEY, mode);
    } catch {
      // Si no se puede guardar, el cambio vale para esta sesión.
    }
    applyNativeScheme(mode);
    set({ mode });
  },
}));

// Con el modo automático, la app sigue al teléfono en vivo.
Appearance.addChangeListener((preferences) => {
  if (useThemeStore.getState().mode === 'system') {
    useThemeStore.setState({ systemScheme: toScheme(preferences.colorScheme) });
  }
});