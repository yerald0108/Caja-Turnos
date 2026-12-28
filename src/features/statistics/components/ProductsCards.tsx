import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { Divider } from '@/components/ui/Divider';
import { shareOfMax } from '@/domain/shift-report';
import type { ProductStat, StockProduct } from '@/domain/statistics';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { makeStyles, radius, spacing } from '@/theme';
import { StatSection } from './StatSection';

type Ranking = 'total' | 'profit';

type TopProps = {
  bySales: readonly ProductStat[];
  byProfit: readonly ProductStat[];
};

const useStyles = makeStyles(({ colors }) => ({
  chips: { flexDirection: 'row', gap: spacing.sm },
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

export function TopProductsCard({ bySales, byProfit }: TopProps) {
  const styles = useStyles();
  const [ranking, setRanking] = useState<Ranking>('total');
  const products = ranking === 'total' ? bySales : byProfit;
  const max = Math.max(1, ...products.map((product) => product[ranking]));

  if (bySales.length === 0) {
    return null;
  }

  return (
    <StatSection
      title="Productos más vendidos"
      subtitle={ranking === 'total' ? 'Por dinero cobrado' : 'Por ganancia que dejan'}
    >
      <View style={styles.chips}>
        <Chip label="Por ventas" selected={ranking === 'total'} onPress={() => setRanking('total')} />
        <Chip label="Por ganancia" selected={ranking === 'profit'} onPress={() => setRanking('profit')} />
      </View>

      {products.map((product, position) => (
        <View key={product.productId} style={styles.row}>
          <View style={styles.rank}>
            <AppText variant="label" tone="secondary">
              {String(position + 1)}
            </AppText>
          </View>
          <View style={styles.info}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
                {product.name}
              </AppText>
              <AppText variant="bodyStrong" tone={product[ranking] < 0 ? 'danger' : 'default'}>
                {formatCurrency(product[ranking])}
              </AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              {`${product.salesCount} ${product.salesCount === 1 ? 'venta' : 'ventas'}`}
            </AppText>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${shareOfMax(product[ranking], max)}%` as const },
                ]}
              />
            </View>
          </View>
        </View>
      ))}
    </StatSection>
  );
}

export function SlowProductsCard({ products }: { products: readonly StockProduct[] }) {
  const styles = useStyles();

  if (products.length === 0) {
    return null;
  }

  return (
    <StatSection
      title="Productos sin ventas"
      subtitle="Tienen stock pero no se vendieron en este periodo"
    >
      {products.map((product, position) => (
        <View key={product.id}>
          {position > 0 ? <Divider /> : null}
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
              {product.name}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {`${formatQuantity(product.stockMilli)} ${product.baseUnit}`}
            </AppText>
          </View>
        </View>
      ))}
    </StatSection>
  );
}