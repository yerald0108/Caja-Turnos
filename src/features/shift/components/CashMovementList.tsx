import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import {
  CASH_MOVEMENT_CATEGORY_LABELS,
  type CashMovement,
} from '@/domain/models/cash-movement';
import { formatTime } from '@/lib/date';
import { formatMoney } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

type Props = { movements: readonly CashMovement[] };

export function CashMovementList({ movements }: Props) {
  if (movements.length === 0) {
    return null;
  }

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Movimientos de caja</AppText>
      {movements.map((movement, index) => (
        <View key={movement.id}>
          {index > 0 ? <Divider /> : null}
          <MovementRow movement={movement} />
        </View>
      ))}
    </Card>
  );
}

function MovementRow({ movement }: { movement: CashMovement }) {
  const { colors } = useTheme();
  const isOut = movement.direction === 'out';
  const Icon = isOut ? ArrowUpRight : ArrowDownLeft;
  const time = formatTime(movement.createdAt);

  return (
    <View style={styles.row}>
      <View
        style={[styles.iconWrap, { backgroundColor: isOut ? colors.dangerSoft : colors.successSoft }]}
      >
        <Icon size={20} color={isOut ? colors.danger : colors.success} strokeWidth={2} />
      </View>
      <View style={styles.texts}>
        <AppText variant="bodyStrong">{CASH_MOVEMENT_CATEGORY_LABELS[movement.category]}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {movement.note ? `${time} · ${movement.note}` : time}
        </AppText>
      </View>
      <AppText variant="bodyStrong" tone={isOut ? 'danger' : 'success'}>
        {`${isOut ? '-' : '+'} ${formatMoney(movement.amount)}`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  texts: { flex: 1, gap: spacing.xs },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});