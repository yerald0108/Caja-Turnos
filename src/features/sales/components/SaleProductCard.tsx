import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import type { ProductWithPresentations } from '@/domain/models/product';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';
import { useSettingsStore } from '@/features/settings/store/settings.store';

type Props = {
  item: ProductWithPresentations;
  /** Abre la hoja para elegir presentación y cantidad. */
  onOpen: () => void;
  /** Botón +: agrega una unidad si hay una sola presentación; si no, abre la hoja. */
  onQuickAdd: () => void;
};

export function SaleProductCard({ item, onOpen, onQuickAdd }: Props) {
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);
  const outOfStock = item.stockMilli <= 0;
  const blocked = outOfStock && stockPolicy === 'block';
  const prices = item.presentations.map((presentation) => presentation.price);
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const priceLabel = `${prices.length > 1 ? 'Desde ' : ''}${formatCurrency(lowestPrice)}`;

  return (
    <Card
      padded={false}
      onPress={onOpen}
      accessibilityLabel={`Vender ${item.name}`}
      style={[styles.card, blocked && styles.dimmed]}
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

        {outOfStock ? (
          <Badge label="Sin stock" tone="danger" />
        ) : (
          <AppText variant="caption" tone="secondary" numberOfLines={1}>
            {`${formatQuantity(item.stockMilli)} ${item.baseUnit}`}
          </AppText>
        )}

        <View style={styles.footer}>
          <AppText variant="price" numberOfLines={1} style={styles.price}>
            {priceLabel}
          </AppText>
          <IconButton
            icon={Plus}
            variant="solid"
            size={38}
            disabled={blocked}
            onPress={onQuickAdd}
            accessibilityLabel={`Agregar ${item.name}`}
          />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { width: '48%' },
  dimmed: { opacity: 0.6 },
  tile: {
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  body: { padding: spacing.md, gap: spacing.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  price: { flex: 1 },
});