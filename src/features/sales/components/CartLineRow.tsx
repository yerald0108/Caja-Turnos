import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import type { PricedLine } from '@/domain/sale-totals';
import { ProductPhoto } from '@/features/products/components/ProductPhoto';
import { formatCurrency } from '@/lib/format';
import { radius, spacing } from '@/theme';
import { QuantityStepper } from './QuantityStepper';

type Props = {
  line: PricedLine;
  photoUri: string | null;
  insufficientStock: boolean;
  onChangeQuantity: (presentationId: string, quantityMilli: number) => void;
};

export function CartLineRow({ line, photoUri, insufficientStock, onChangeQuantity }: Props) {
  return (
    <View style={styles.row}>
      <ProductPhoto
        uri={photoUri}
        name={line.productName}
        letterVariant="heading"
        style={styles.photo}
      />

      <View style={styles.info}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {line.productName}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {`${line.presentationName} · ${formatCurrency(line.unitPrice)}`}
        </AppText>
        {insufficientStock ? <Badge label="Stock insuficiente" tone="danger" /> : null}
      </View>

      <View style={styles.side}>
        <AppText variant="bodyStrong">{formatCurrency(line.lineTotal)}</AppText>
        <QuantityStepper
          quantityMilli={line.quantityMilli}
          onChange={(next) => onChangeQuantity(line.presentationId, next)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  photo: { width: 52, height: 52, borderRadius: radius.md },
  info: { flex: 1, gap: spacing.xs },
  side: { alignItems: 'flex-end', gap: spacing.sm },
});