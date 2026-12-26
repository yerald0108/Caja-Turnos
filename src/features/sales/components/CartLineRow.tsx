import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import type { PricedLine } from '@/domain/sale-totals';
import { formatCurrency } from '@/lib/format';
import { spacing } from '@/theme';
import { QuantityStepper } from './QuantityStepper';

type Props = {
  line: PricedLine;
  insufficientStock: boolean;
  onChangeQuantity: (presentationId: string, quantityMilli: number) => void;
};

export function CartLineRow({ line, insufficientStock, onChangeQuantity }: Props) {
  return (
    <View style={styles.row}>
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
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  info: { flex: 1, gap: spacing.xs },
  side: { alignItems: 'flex-end', gap: spacing.sm },
});