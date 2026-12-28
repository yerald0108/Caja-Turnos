import {
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Undo2,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import {
  STOCK_MOVEMENT_LABELS,
  WASTE_REASON_LABELS,
  type StockMovementType,
  type WasteReason,
} from '@/constants/stock-reasons';
import type { BalancedEntry } from '@/domain/inventory';
import type { StockMovement } from '@/domain/models/stock-movement';
import { formatDateTime } from '@/lib/date';
import { formatQuantity } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

const ICONS: Record<StockMovementType, LucideIcon> = {
  initial: Package,
  purchase: ArrowDownLeft,
  manual_in: ArrowDownLeft,
  manual_out: ArrowUpRight,
  sale: ShoppingBag,
  sale_void: Undo2,
  waste: Trash2,
  adjustment: SlidersHorizontal,
};

type Props = {
  entry: BalancedEntry<StockMovement>;
  /** Unidad base del producto, en plural: "onzas". */
  unit: string;
};

function detailOf(movement: StockMovement): string | null {
  const parts: string[] = [];
  if (movement.type === 'waste' && movement.reason && movement.reason in WASTE_REASON_LABELS) {
    parts.push(WASTE_REASON_LABELS[movement.reason as WasteReason]);
  } else if (movement.type === 'sale_void' && movement.reason) {
    parts.push(movement.reason);
  }
  if (movement.note) {
    parts.push(movement.note);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function StockMovementRow({ entry, unit }: Props) {
  const { colors } = useTheme();
  const positive = entry.quantityMilli > 0;
  const Icon = ICONS[entry.type];
  const detail = detailOf(entry);
  const sign = positive ? '+' : '-';

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: positive ? colors.successSoft : colors.dangerSoft },
        ]}
      >
        <Icon size={20} color={positive ? colors.success : colors.danger} strokeWidth={2} />
      </View>

      <View style={styles.texts}>
        <AppText variant="bodyStrong">{STOCK_MOVEMENT_LABELS[entry.type]}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {detail ? `${formatDateTime(entry.createdAt)} · ${detail}` : formatDateTime(entry.createdAt)}
        </AppText>
      </View>

      <View style={styles.amounts}>
        <AppText variant="bodyStrong" tone={positive ? 'success' : 'danger'}>
          {`${sign} ${formatQuantity(Math.abs(entry.quantityMilli))} ${unit}`}
        </AppText>
        <AppText variant="caption" tone="muted">
          {`Saldo ${formatQuantity(entry.balanceAfterMilli)}`}
        </AppText>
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
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.xs },
  amounts: { alignItems: 'flex-end', gap: spacing.xs },
});