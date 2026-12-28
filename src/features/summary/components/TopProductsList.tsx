import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import type { TopProduct } from '@/domain/models/shift-report';
import { shareOfMax } from '@/domain/shift-report';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { makeStyles, radius, spacing } from '@/theme';

type Props = { products: readonly TopProduct[] };

const useStyles = makeStyles(({ colors }) => ({
  card: { gap: spacing.lg },
  header: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rank: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: spacing.xs },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  name: { flex: 1 },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
}));

export function TopProductsList({ products }: Props) {
  const styles = useStyles();

  if (products.length === 0) {
    return null;
  }

  const max = Math.max(...products.map((product) => product.total));

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Productos más vendidos</AppText>
        <AppText variant="caption" tone="muted">
          Por dinero cobrado
        </AppText>
      </View>

      {products.map((product, index) => (
        <View key={product.productId} style={styles.row}>
          <View style={styles.rank}>
            <AppText variant="label" tone="secondary">
              {String(index + 1)}
            </AppText>
          </View>

          <View style={styles.info}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
                {product.productName}
              </AppText>
              <AppText variant="bodyStrong">{formatCurrency(product.total)}</AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              {`${formatQuantity(product.baseQuantityMilli)} ${product.baseUnit}`}
            </AppText>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${shareOfMax(product.total, max)}%` as const },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </Card>
  );
}