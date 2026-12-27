import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { MetricComparison, Trend } from '@/domain/shift-comparison';
import { formatPercent } from '@/lib/format';
import { colors, radius, spacing } from '@/theme';

const LOOK: Record<Trend, { background: string; color: string; icon: LucideIcon }> = {
  up: { background: colors.successSoft, color: colors.success, icon: TrendingUp },
  down: { background: colors.dangerSoft, color: colors.danger, icon: TrendingDown },
  same: { background: colors.surfaceMuted, color: colors.textSecondary, icon: Minus },
};

function textOf(metric: MetricComparison): string {
  if (metric.trend === 'same') {
    return 'Igual';
  }
  if (metric.percent === null) {
    return metric.difference > 0 ? 'Nuevo' : '—';
  }
  return `${metric.percent > 0 ? '+' : ''}${formatPercent(metric.percent)}`;
}

export function TrendChip({ metric }: { metric: MetricComparison }) {
  const look = LOOK[metric.trend];
  const Icon = look.icon;

  return (
    <View style={[styles.chip, { backgroundColor: look.background }]}>
      <Icon size={14} color={look.color} strokeWidth={2} />
      <AppText variant="caption" style={{ color: look.color }}>
        {textOf(metric)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
});