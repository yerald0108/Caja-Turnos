import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { CountSummary } from '@/domain/product-count';
import { radius, spacing, useTheme } from '@/theme';

type Props = { summary: CountSummary };

/** Cuatro recuadros con cuántos productos cuadran, faltan, sobran o quedaron sin contar. */
export function CountStats({ summary }: Props) {
  const { colors } = useTheme();

  const tiles = [
    { label: 'Cuadran', value: summary.exact, color: colors.success, background: colors.successSoft },
    { label: 'Faltan', value: summary.short, color: colors.danger, background: colors.dangerSoft },
    { label: 'Sobran', value: summary.over, color: colors.warning, background: colors.warningSoft },
    {
      label: 'Sin contar',
      value: summary.uncounted,
      color: colors.textSecondary,
      background: colors.surfaceMuted,
    },
  ];

  return (
    <View style={styles.row}>
      {tiles.map((tile) => (
        <View key={tile.label} style={[styles.tile, { backgroundColor: tile.background }]}>
          <AppText variant="title" style={{ color: tile.color }}>
            {String(tile.value)}
          </AppText>
          <AppText variant="caption" style={{ color: tile.color }} numberOfLines={1}>
            {tile.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
});