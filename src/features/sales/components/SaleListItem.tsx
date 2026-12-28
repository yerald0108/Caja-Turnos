import { ArrowLeftRight, Banknote } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import type { SaleItem } from '@/domain/models/sale';
import { formatTime } from '@/lib/date';
import { formatCurrency, formatQuantity } from '@/lib/format';
import type { SaleListEntry } from '@/services/sale.service';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

type Props = {
  entry: SaleListEntry;
  onPress: () => void;
};

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconVoided: { opacity: 0.6 },
  texts: { flex: 1, gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  struck: { textDecorationLine: 'line-through' },
}));

function summarizeItems(items: readonly SaleItem[]): string {
  if (items.length === 0) {
    return 'Sin productos';
  }
  const shown = items
    .slice(0, 2)
    .map((item) => `${item.productName} ${item.presentationName} x${formatQuantity(item.quantityMilli)}`);
  const extra = items.length - shown.length;
  return extra > 0 ? `${shown.join(', ')} y ${extra} más` : shown.join(', ');
}

export function SaleListItem({ entry, onPress }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { sale, items } = entry;
  const voided = sale.status === 'voided';
  const Icon = sale.paymentMethod === 'cash' ? Banknote : ArrowLeftRight;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver venta ${sale.number}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.icon, voided && styles.iconVoided]}>
        <Icon size={20} color={voided ? colors.textMuted : colors.text} strokeWidth={1.75} />
      </View>

      <View style={styles.texts}>
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong" tone={voided ? 'muted' : 'default'}>
            {`Venta #${sale.number}`}
          </AppText>
          {voided ? <Badge label="Anulada" tone="danger" /> : null}
        </View>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {`${formatTime(sale.createdAt)} · ${summarizeItems(items)}`}
        </AppText>
      </View>

      <AppText
        variant="bodyStrong"
        tone={voided ? 'muted' : 'default'}
        style={voided ? styles.struck : undefined}
      >
        {formatCurrency(sale.total)}
      </AppText>
    </Pressable>
  );
}