import { colorScheme } from './appearance';
import { palettes, type Palette } from './palettes';

export type { Palette } from './palettes';

/** Los colores del tema activo en esta sesión. */
export const colors: Palette = palettes[colorScheme];