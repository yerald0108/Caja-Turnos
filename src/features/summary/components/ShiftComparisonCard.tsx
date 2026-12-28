import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import {
  compareShifts,
  type MetricComparison,
  type Trend,
} from '@/domain/shift-comparison';
import type { ShiftSummary } from '@/domain/shift-summary';
import { usePreviousShift } from '@/features/summary/hooks/usePreviousShift';
import { formatDayLabel, nowMs } from '@/lib/date';
import { formatCurrency, formatMoney, formatPercent } from '@/lib/format';
import { radius, spacing, useTheme, type ColorKey } from '@/theme';

type Props = { current: ShiftSummary };

type Kind = 'money' | 'count';

const TREND_LOOK: Record<Trend, { background: ColorKey; color: ColorKey; icon: LucideIcon }> = {
  up: { background: 'successSoft', color: 'success', icon: TrendingUp },
  down: { background: 'dangerSoft', color: 'danger', icon: TrendingDown },
  same: { background: 'surfaceMuted', color: 'textSecondary', icon: Minus },
};

function formatValue(value: number, kind: Kind): string {
  return kind === 'money' ? formatCurrency(value) : String(value);
}

function formatDelta(metric: MetricComparison, kind: Kind): string {
  if (metric.trend === 'same') {
    return 'Igual';
  }
  const sign = metric.difference > 0 ? '+' : '-';
  const amount =
    kind === 'money' ? `${formatMoney(Math.abs(metric.difference))} CUP` : String(Math.abs(metric.difference));
  if (metric.percent === null) {
    return `${sign}${amount}`;
  }
  const percent = `${metric.percent > 0 ? '+' : ''}${formatPercent(metric.percent)}`;
  return `${sign}${amount} · ${percent}`;
}

export function ShiftComparisonCard({ current }: Props) {
  const previous = usePreviousShift();

  if (previous === undefined) {
    return null;
  }

  if (previous === null) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">Comparativa</AppText>
        <AppText tone="secondary">
          Cuando cierres tu primer turno podrás comparar aquí cómo va el siguiente.
        </AppText>
      </Card>
    );
  }

  const comparison = compareShifts(current, previous.summary);
  const day = formatDayLabel(previous.shift.openedAt, nowMs()).toLowerCase();

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Comparado con el turno anterior</AppText>
        <AppText variant="caption" tone="muted">
          {`Turno cerrado: ${day}`}
        </AppText>
      </View>

      <Metric label="Total vendido" metric={comparison.salesTotal} kind="money" />
      <Divider />
      <Metric label="Cantidad de ventas" metric={comparison.salesCount} kind="count" />
      <Divider />
      <Metric label="Ganancia neta" metric={comparison.netProfit} kind="money" />
    </Card>
  );
}

function Metric({ label, metric, kind }: { label: string; metric: MetricComparison; kind: Kind }) {
  const { colors } = useTheme();
  const look = TREND_LOOK[metric.trend];
  const Icon = look.icon;

  return (
    <View style={styles.metric}>
      <View style={styles.rowBetween}>
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
        <View style={[styles.chip, { backgroundColor: colors[look.background] }]}>
          <Icon size={16} color={colors[look.color]} strokeWidth={2} />
          <AppText variant="caption" style={{ color: colors[look.color] }}>
            {formatDelta(metric, kind)}
          </AppText>
        </View>
      </View>
      <View style={styles.rowBetween}>
        <AppText variant="price">{formatValue(metric.current, kind)}</AppText>
        <AppText variant="caption" tone="muted">
          {`Antes: ${formatValue(metric.previous, kind)}`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  texts: { gap: spacing.xs },
  metric: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
});