import { StyleSheet, View } from 'react-native';
import { BarChart } from '@/components/charts/BarChart';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import {
  WEEKDAY_LABELS,
  WEEKDAY_NAMES,
  formatHour,
  formatHourRange,
  peakIndex,
  type ProductPeak,
} from '@/domain/statistics';
import { formatCurrency, formatMoney } from '@/lib/format';
import { spacing } from '@/theme';
import { StatSection } from './StatSection';

function salesWord(count: number): string {
  return `${count} ${count === 1 ? 'venta' : 'ventas'}`;
}

export function HourlyCard({ count }: { count: readonly number[] }) {
  const peak = peakIndex(count);
  const subtitle =
    peak === null
      ? 'Sin ventas en este periodo'
      : `Horario pico: ${formatHourRange(peak)} · ${salesWord(count[peak] ?? 0)}`;

  return (
    <StatSection title="Ventas por hora" subtitle={subtitle}>
      <BarChart
        data={count.map((value, hour) => ({
          label: formatHour(hour),
          value,
          highlight: hour === peak,
        }))}
        labelEvery={3}
      />
    </StatSection>
  );
}

export function WeekdayCard({ total }: { total: readonly number[] }) {
  const peak = peakIndex(total);
  const subtitle =
    peak === null
      ? 'Sin ventas en este periodo'
      : `Mejor día: ${WEEKDAY_NAMES[peak]} · ${formatCurrency(total[peak] ?? 0)}`;

  return (
    <StatSection title="Ventas por día de la semana" subtitle={subtitle}>
      <BarChart
        data={total.map((value, position) => ({
          label: WEEKDAY_LABELS[position] ?? '',
          value,
          highlight: position === peak,
        }))}
        formatValue={formatMoney}
      />
    </StatSection>
  );
}

export function ProductPeaksCard({ peaks }: { peaks: readonly ProductPeak[] }) {
  if (peaks.length === 0) {
    return null;
  }

  return (
    <StatSection
      title="Horario pico por producto"
      subtitle="La hora en que más se vende cada uno de tus productos más vendidos"
    >
      {peaks.map((peak, position) => (
        <View key={peak.productId}>
          {position > 0 ? <Divider /> : null}
          <View style={styles.row}>
            <View style={styles.texts}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {peak.name}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {`Pico: ${formatHourRange(peak.peakHour)}`}
              </AppText>
            </View>
            <View style={styles.counts}>
              <AppText variant="bodyStrong">{salesWord(peak.totalSales)}</AppText>
              <AppText variant="caption" tone="muted">
                {`${peak.peakSales} en su hora pico`}
              </AppText>
            </View>
          </View>
        </View>
      ))}
    </StatSection>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  texts: { flex: 1, gap: spacing.xs },
  counts: { alignItems: 'flex-end', gap: spacing.xs },
});