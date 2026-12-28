import { themes } from './theme';
import { initialScheme } from './theme-store';

/**
 * @deprecated Colores fijos del tema con el que abrió la app: no cambian en vivo.
 * Usa `useTheme()` o `makeStyles()`. Se elimina al terminar la migración.
 */
export const colors = themes[initialScheme].colors;