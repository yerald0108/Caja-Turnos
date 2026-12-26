import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatDayLabel, formatTime } from '@/lib/date';
import { formatCurrency } from '@/lib/format';
import type { ShiftHistoryEntry } from '@/services/shift.service';
import { spacing } from '@/theme';
import { ShiftCashBadge } from './ShiftCashBadge';

type Props = {
  entry: ShiftHistoryEntry;
  now: number;
  onPress: () => void;
};

export function ShiftHistoryItem({ entry, now, onPress }: Props) {
  const { shift, summary } = entry;
  const day = formatDayLabel(shift.openedAt, now);
  const closedAt = shift.closedAt ?? shift.openedAt;
  const count = summary.salesCount;

  return (
    <Card onPress={onPress} accessibilityLabel={`Ver el turno de ${day}`} style={styles.card}>
      <View style={styles.row}>
        <View style={styles.texts}>
          <AppText variant="heading">{day}</AppText>
          <AppText variant="caption" tone="muted">
            {`${formatTime(shift.openedAt)} - ${formatTime(closedAt)}`}
          </AppText>
        </View>

        <View style={styles.amounts}>
          <AppText variant="price">{formatCurrency(summary.salesTotal)}</AppText>
          <AppText variant="caption" tone={summary.netProfit < 0 ? 'danger' : 'secondary'}>
            {`Ganancia ${formatCurrency(summary.netProfit)}`}
          </AppText>
        </View>
      </View>

      <View style={styles.badges}>
        <Badge label={`${count} ${count === 1 ? 'venta' : 'ventas'}`} />
        <ShiftCashBadge difference={shift.cashDifference} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  texts: { gap: spacing.xs },
  amounts: { alignItems: 'flex-end', gap: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});