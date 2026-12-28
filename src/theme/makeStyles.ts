import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { useTheme } from './ThemeProvider';
import type { Theme } from './theme';

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Crea los estilos de un componente a partir del tema.
 *
 *   const useStyles = makeStyles(({ colors }) => ({ card: { backgroundColor: colors.surface } }));
 *   function Card() { const styles = useStyles(); ... }
 *
 * Los estilos se crean una sola vez por tema y se comparten entre todos los componentes.
 */
export function makeStyles<T extends NamedStyles>(factory: (theme: Theme) => T): () => T {
  const cache = new Map<Theme, T>();

  return function useStyles(): T {
    const theme = useTheme();
    let styles = cache.get(theme);
    if (!styles) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme, styles);
    }
    return styles;
  };
}