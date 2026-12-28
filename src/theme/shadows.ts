import { themes } from './theme';
import { initialScheme } from './theme-store';

/** @deprecated Sombras fijas del tema con el que abrió la app. Usa `useTheme()` o `makeStyles()`. */
export const shadows = themes[initialScheme].shadows;