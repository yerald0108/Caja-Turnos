import { Image } from 'expo-image';
import { Package } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { makeStyles, useTheme } from '@/theme';

type Props = {
  /** Foto como "data URI", o null si el producto no tiene. */
  uri: string | null;
  name: string;
  style?: StyleProp<ViewStyle>;
  /** Tamaño de la letra inicial cuando no hay foto. */
  letterVariant?: 'display' | 'heading';
};

const useStyles = makeStyles(({ colors }) => ({
  box: {
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
}));

/** Foto del producto. Sin foto muestra la letra inicial y, sin nombre, un icono de caja. */
export function ProductPhoto({ uri, name, style, letterVariant = 'display' }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const letter = name.trim().charAt(0).toUpperCase();

  return (
    <View style={[styles.box, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          transition={120}
          accessibilityLabel={`Foto de ${name}`}
          style={StyleSheet.absoluteFill}
        />
      ) : letter ? (
        <AppText variant={letterVariant} tone="secondary">
          {letter}
        </AppText>
      ) : (
        <Package size={32} color={colors.textMuted} strokeWidth={1.5} />
      )}
    </View>
  );
}