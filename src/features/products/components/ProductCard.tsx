import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { stockLevel } from '@/domain/inventory';
import type { ProductWithPresentations } from '@/domain/models/product';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

type Props = {
  item: ProductWithPresentations;
  onPress: () => void;
};

export function ProductCard({ item, onPress }: Props) {
  const level = stockLevel(item.stockMilli, item.minStockMilli);
  const prices = item.presentations.map((presentation) => presentation.price);
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : null;
  const priceLabel =
    lowestPrice === null
      ? 'Sin precio'
      : `${prices.length > 1 ? 'Desde ' : ''}${formatCurrency(lowestPrice)}`;

  return (
    <Card
      padded={false}
      onPress={onPress}
      accessibilityLabel={`Opciones de ${item.name}`}
      style={styles.card}
    >
      <View style={styles.tile}>
        <AppText variant="display" tone="secondary">
          {item.name.charAt(0).toUpperCase()}
        </AppText>
      </View>

      <View style={styles.body}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {item.name}
        </AppText>

        {level === 'out' ? (
          <Badge label="Sin stock" tone="danger" />
        ) : (
          <>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {`${formatQuantity(item.stockMilli)} ${item.baseUnit}`}
            </AppText>
            {level === 'low' ? <Badge label="Poco stock" tone="warning" /> : null}
          </>
        )}

        <AppText variant="price" numberOfLines={1}>
          {priceLabel}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { width: '48%' },
  tile: {
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  body: { padding: spacing.md, gap: spacing.xs },
});