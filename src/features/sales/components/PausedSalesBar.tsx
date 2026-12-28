import { Pause } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { HeldSale } from '@/domain/models/held-sale';
import { resolveCart, type CatalogIndex } from '@/features/sales/cart';
import { formatElapsed } from '@/lib/date';
import { formatCurrency } from '@/lib/format';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

type Props = {
  sales: readonly HeldSale[];
  index: CatalogIndex;
  now: number;
  onResume: (id: string) => void;
  onDiscard: (id: string) => void;
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  wrapper: { gap: spacing.sm, paddingTop: spacing.md },
  row: { gap: spacing.md, paddingBottom: spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...shadows.soft,
  },
  pressed: { opacity: 0.8 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { gap: 2 },
}));

export function PausedSalesBar({ sales, index, now, onResume, onDiscard }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.wrapper}>
      <AppText variant="caption" tone="secondary">
        Ventas en pausa · mantén presionada una para descartarla
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {sales.map((sale) => {
          const total = resolveCart(sale.lines, index).totals.total;
          const count = sale.lines.length;
          return (
            <Pressable
              key={sale.id}
              accessibilityRole="button"
              accessibilityLabel={`Retomar venta pausada de ${formatCurrency(total)}`}
              onPress={() => onResume(sale.id)}
              onLongPress={() => onDiscard(sale.id)}
              style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <Pause size={18} color={colors.text} strokeWidth={2} />
              </View>
              <View style={styles.texts}>
                <AppText variant="bodyStrong">{formatCurrency(total)}</AppText>
                <AppText variant="caption" tone="secondary">
                  {`${sale.correction ? `Corrige #${sale.correction.number} · ` : ''}${count} ${count === 1 ? 'producto' : 'productos'} · ${formatElapsed(sale.updatedAt, now)}`}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}