import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import type { ProductWithPresentations } from '@/domain/models/product';
import { ProductPhoto } from '@/features/products/components/ProductPhoto';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

type Props = {
  item: ProductWithPresentations;
  /** Unidades de este producto que hay en la venta actual, en milésimas. 0 si no está. */
  unitsInSale: number;
  /** Tocar la tarjeta o el botón +: agrega el producto, o abre las presentaciones si tiene varias. */
  onPress: () => void;
  /** Mantener presionada la tarjeta: elegir la presentación y la cantidad a mano. */
  onLongPress: () => void;
  /** Botón −: quita una unidad de este producto de la venta. */
  onRemoveOne: () => void;
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  card: { width: '48%', borderWidth: 1.5, borderColor: 'transparent' },
  dimmed: { opacity: 0.6 },
  inSale: { borderColor: colors.primary },
  tile: {
    height: 104,
    overflow: 'hidden',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  minus: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  pressed: { opacity: 0.7 },
  count: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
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
}));

export function SaleProductCard({ item, unitsInSale, onPress, onLongPress, onRemoveOne }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);
  const outOfStock = item.stockMilli <= 0;
  const blocked = outOfStock && stockPolicy === 'block';
  const inSale = unitsInSale > 0;

  const prices = item.presentations.map((presentation) => presentation.price);
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const priceLabel = `${prices.length > 1 ? 'Desde ' : ''}${formatCurrency(lowestPrice)}`;

  return (
    <Card
      padded={false}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityLabel={`Vender ${item.name}`}
      style={[styles.card, blocked && styles.dimmed, inSale && styles.inSale]}
    >
      <View style={styles.tile}>
        <ProductPhoto uri={item.photoUri} name={item.name} style={StyleSheet.absoluteFill} />

        {inSale ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Quitar una unidad de ${item.name}`}
              hitSlop={8}
              onPress={onRemoveOne}
              style={({ pressed }) => [styles.minus, pressed && styles.pressed]}
            >
              <Minus size={18} color={colors.text} strokeWidth={2.25} />
            </Pressable>

            <View style={styles.count}>
              <AppText variant="label" tone="inverse">
                {`×${formatQuantity(unitsInSale)}`}
              </AppText>
            </View>
          </>
        ) : null}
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
            onPress={onPress}
            accessibilityLabel={`Agregar ${item.name}`}
          />
        </View>
      </View>
    </Card>
  );
}