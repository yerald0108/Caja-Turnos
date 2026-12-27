import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { formatQuantity } from '@/lib/format';
import { colors, radius, shadows, spacing } from '@/theme';

export type Selection = {
  /** Cambia con cada toque, para reiniciar el tiempo que el aviso se queda en pantalla. */
  key: number;
  productId: string;
  name: string;
  /** Presentación que se tocó. Solo se informa en productos con varias presentaciones. */
  presentation: string | null;
};

type Props = {
  selection: Selection | null;
  /** Unidades de ese producto que hay ahora en la venta, en milésimas. */
  count: number;
};

const VISIBLE_MS = 2600;

export function SelectionBanner({ selection, count }: Props) {
  const [opacity] = useState(() => new Animated.Value(0));
  const key = selection?.key ?? null;

  useEffect(() => {
    if (key === null) {
      opacity.setValue(0);
      return undefined;
    }

    Animated.timing(opacity, { toValue: 1, duration: 140, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 240, useNativeDriver: true }).start();
    }, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [key, opacity]);

  if (!selection) {
    return null;
  }

  const translateY = opacity.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  const removed = count <= 0;
  const subtitle = removed
    ? 'Quitado de la venta'
    : selection.presentation
      ? `${selection.presentation} · en la venta`
      : 'En la venta';

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { opacity, transform: [{ translateY }] }]}
    >
      <View style={styles.card}>
        <View style={styles.texts}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {selection.name}
          </AppText>
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        </View>
        <View style={[styles.pill, removed && styles.pillRemoved]}>
          <AppText variant="price" tone={removed ? 'secondary' : 'inverse'}>
            {removed ? '0' : `×${formatQuantity(count)}`}
          </AppText>
        </View>
      </View>
    </Animated.View>
  );
}

/** Alto del botón grande + margen inferior + separación: deja el aviso justo encima de la barra Ver venta. */
const ABOVE_CART_BAR = 58 + spacing.lg + spacing.md;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: ABOVE_CART_BAR,
    // Solo informa: los toques pasan al contenido que queda debajo.
    pointerEvents: 'none',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingLeft: spacing.xl,
    paddingRight: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadows.floating,
  },
  texts: { flex: 1, gap: spacing.xs },
  pill: {
    minWidth: 64,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  pillRemoved: { backgroundColor: colors.surfaceMuted },
});