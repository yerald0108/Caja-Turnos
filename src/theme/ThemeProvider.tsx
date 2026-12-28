import * as SystemUI from 'expo-system-ui';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { resolveScheme } from '@/domain/appearance';
import { themes, type Theme } from './theme';
import { useThemeStore } from './theme-store';

const ThemeContext = createContext<Theme>(themes.light);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useThemeStore((state) => state.mode);
  const systemScheme = useThemeStore((state) => state.systemScheme);
  const theme = themes[resolveScheme(mode, systemScheme)];

  useEffect(() => {
    // El fondo de la ventana de Android también cambia, para que no haya destellos.
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, [theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** El tema activo. Se actualiza solo cuando el usuario (o el teléfono) cambia de tema. */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}

/** El modo elegido por el usuario y la forma de cambiarlo. */
export function useThemeMode() {
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  return { mode, setMode };
}