import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LineChart } from '@/components/charts/LineChart';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { peakIndex, type TrendPoint } from '@/domain/statistics';
import { formatDate } from '@/lib/date';
import { formatCurrency, formatMoney } from '@/lib/format';
import { spacing } from '@/theme';
import { StatSection } from './StatSection';

type Metric = 'total' | 'profit';

type Props = {
  trend: readonly TrendPoint[];
  bucketDays: number;
};

export function SalesTrendCard({ trend, bucketDays }: Props) {
  const [metric, setMetric] = useState<Metric>('total');

  const values = trend.map((point) => (metric === 'total' ? point.total : point.profit));
  const sum = values.reduce((total, value) => total + value, 0);
  const best = peakIndex(values);
  const bestPoint = best === null ? undefined : trend[best];

  const subtitle =
    bestPoint === undefined || best === null
      ? 'Sin datos en este periodo'
      : bucketDays > 1
        ? `Mejor semana (desde ${formatDate(bestPoint.startMs)}): ${formatCurrency(values[best])}`
        : `Mejor día: ${formatDate(bestPoint.startMs)} · ${formatCurrency(values[best])}`;

  return (
    <StatSection title={bucketDays > 1 ? 'Ventas por semana' : 'Ventas por día'} subtitle={subtitle}>
      <View style={styles.row}>
        <Chip label="Ventas" selected={metric === 'total'} onPress={() => setMetric('total')} />
        <Chip label="Ganancia" selected={metric === 'profit'} onPress={() => setMetric('profit')} />
      </View>

      <AppText variant="display">{formatCurrency(sum)}</AppText>

      <LineChart
        data={trend.map((point, position) => ({
          label: point.label,
          value: Math.max(0, values[position] ?? 0),
        }))}
        formatValue={formatMoney}
      />
    </StatSection>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
});