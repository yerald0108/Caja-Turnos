import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import type { MetricComparison } from '@/domain/shift-comparison';
import type { Statistics } from '@/domain/statistics';
import { formatCurrency } from '@/lib/format';
import { spacing } from '@/theme';
import { TrendChip } from './TrendChip';

type Props = { stats: Statistics };

export function KpiGrid({ stats }: Props) {
  const { current } = stats;

  return (
    <View style={styles.wrap}>
      <View style={styles.grid}>
        <Kpi label="Total vendido" value={formatCurrency(current.total)} metric={stats.totalDelta} />
        <Kpi
          label="Ganancia neta"
          value={formatCurrency(current.netProfit)}
          metric={stats.profitDelta}
          negative={current.netProfit < 0}
        />
        <Kpi label="Ventas" value={String(current.count)} metric={stats.countDelta} />
        <Kpi label="Ticket promedio" value={formatCurrency(current.averageTicket)} />
      </View>
      <AppText variant="caption" tone="muted">
        {`Los cambios comparan con los ${stats.days} días anteriores.`}
      </AppText>
    </View>
  );
}

type KpiProps = {
  label: string;
  value: string;
  metric?: MetricComparison;
  negative?: boolean;
};

function Kpi({ label, value, metric, negative = false }: KpiProps) {
  return (
    <Card style={styles.card}>
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      <AppText variant="title" tone={negative ? 'danger' : 'default'} numberOfLines={1}>
        {value}
      </AppText>
      {metric ? <TrendChip metric={metric} /> : <View style={styles.spacer} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  card: { flexBasis: '47%', flexGrow: 1, gap: spacing.sm },
  spacer: { height: 22 },
});