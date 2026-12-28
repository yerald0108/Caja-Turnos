import type { ViewStyle } from 'react-native';
import type { ColorScheme } from '@/domain/appearance';
import { palettes, type Palette } from './palettes';

export function buildShadows(scheme: ColorScheme) {
  const dark = scheme === 'dark';
  const shadowColor = dark ? '#000000' : '#1F2D4D';

  return {
    soft: {
      shadowColor,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: dark ? 0.35 : 0.07,
      shadowRadius: 12,
      elevation: 2,
    },
    floating: {
      shadowColor,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: dark ? 0.5 : 0.14,
      shadowRadius: 20,
      elevation: 6,
    },
  } as const satisfies Record<string, ViewStyle>;
}

export type Shadows = ReturnType<typeof buildShadows>;

export type Theme = {
  scheme: ColorScheme;
  isDark: boolean;
  colors: Palette;
  shadows: Shadows;
};

function buildTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    isDark: scheme === 'dark',
    colors: palettes[scheme],
    shadows: buildShadows(scheme),
  };
}

/** Los dos temas, creados una sola vez. Al cambiar de tema solo cambia cuál se entrega. */
export const themes: Record<ColorScheme, Theme> = {
  light: buildTheme('light'),
  dark: buildTheme('dark'),
};