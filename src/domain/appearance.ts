export const THEME_MODES = ['system', 'light', 'dark'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

export type ColorScheme = 'light' | 'dark';

export const DEFAULT_THEME_MODE: ThemeMode = 'system';

export const THEME_MODE_LABELS: Record<ThemeMode, string> = {
  system: 'Automático',
  light: 'Claro',
  dark: 'Oscuro',
};

export const THEME_MODE_DESCRIPTIONS: Record<ThemeMode, string> = {
  system: 'Usa el mismo tema que tu teléfono cada vez que abres la app.',
  light: 'Fondo blanco suave, ideal para lugares con mucha luz.',
  dark: 'Fondo oscuro, más cómodo con poca luz y que cansa menos la vista.',
};

/** Lee el tema guardado. Cualquier valor vacío o desconocido se trata como el valor por defecto. */
export function parseThemeMode(value: string | null | undefined): ThemeMode {
  return (THEME_MODES as readonly string[]).includes(value ?? '')
    ? (value as ThemeMode)
    : DEFAULT_THEME_MODE;
}

/** El tema que se dibuja: en "Automático" es el del teléfono, y si no se sabe, claro. */
export function resolveScheme(
  mode: ThemeMode,
  system: ColorScheme | null | undefined,
): ColorScheme {
  if (mode === 'system') {
    return system === 'dark' ? 'dark' : 'light';
  }
  return mode;
}