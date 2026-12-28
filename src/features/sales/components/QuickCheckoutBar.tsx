import { ArrowRight, QrCode, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatCurrency, formatMoney } from '@/lib/format';
import { makeStyles, radius, spacing } from '@/theme';

type Props = {
  total: number;
  productCount: number;
  /** Número de la venta que se está corrigiendo, si es una corrección. */
  correctionNumber: number | null;
  /** Montos de pago en efectivo: el primero es el total exacto. */
  cashAmounts: readonly number[];
  /** No se puede cobrar porque falta stock. */
  blocked: boolean;
  saving: boolean;
  onCash: (amount: number) => void;
  onTransfer: () => void;
  onOpenCart: () => void;
  onDiscard: () => void;
  onHeight: (height: number) => void;
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.sm,
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.floating,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  totalBlock: { flex: 1, gap: spacing.xs },
  group: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
}));

export function QuickCheckoutBar({
  total,
  productCount,
  correctionNumber,
  cashAmounts,
  blocked,
  saving,
  onCash,
  onTransfer,
  onOpenCart,
  onDiscard,
  onHeight,
}: Props) {
  const styles = useStyles();
  const subtitle =
    correctionNumber !== null
      ? `Corrige la venta #${correctionNumber}`
      : `Total · ${productCount} ${productCount === 1 ? 'producto' : 'productos'}`;

  return (
    <View style={styles.bar} onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <View style={styles.top}>
        <View style={styles.totalBlock}>
          <AppText variant="caption" tone="secondary">
            {subtitle}
          </AppText>
          <AppText variant="display" numberOfLines={1}>
            {formatCurrency(total)}
          </AppText>
        </View>
        <IconButton
          icon={Trash2}
          accessibilityLabel="Vaciar la venta"
          disabled={saving}
          onPress={onDiscard}
        />
      </View>

      {blocked ? (
        <Badge tone="danger" label="No hay stock suficiente. Revisa la venta" />
      ) : (
        <View style={styles.group}>
          <AppText variant="label" tone="secondary">
            Cobrar en efectivo con
          </AppText>
          <View style={styles.row}>
            {cashAmounts.map((amount, position) => (
              <Button
                key={amount}
                label={position === 0 ? 'Justo' : formatMoney(amount)}
                variant={position === 0 ? 'primary' : 'secondary'}
                size="md"
                fullWidth={false}
                style={styles.flex}
                disabled={saving}
                onPress={() => onCash(amount)}
              />
            ))}
          </View>
        </View>
      )}

      <View style={styles.row}>
        <Button
          label="Transferencia"
          icon={QrCode}
          variant="secondary"
          size="md"
          fullWidth={false}
          style={styles.flex}
          disabled={blocked || saving}
          onPress={onTransfer}
        />
        <Button
          label="Ver venta"
          trailingIcon={ArrowRight}
          variant="ghost"
          size="md"
          fullWidth={false}
          style={styles.flex}
          disabled={saving}
          onPress={onOpenCart}
        />
      </View>
    </View>
  );
}