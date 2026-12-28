import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { MetricComparison, Trend } from '@/domain/shift-comparison';
import { formatPercent } from '@/lib/format';
import { radius, spacing, useTheme, type ColorKey } from '@/theme';

const LOOK: Record<Trend, { background: ColorKey; color: ColorKey; icon: LucideIcon }> = {
  up: { background: 'successSoft', color: 'success', icon: TrendingUp },
  down: { background: 'dangerSoft', color: 'danger', icon: TrendingDown },
  same: { background: 'surfaceMuted', color: 'textSecondary', icon: Minus },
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
  const { colors } = useTheme();
  const look = LOOK[metric.trend];
  const Icon = look.icon;

  return (
    <View style={[styles.chip, { backgroundColor: colors[look.background] }]}>
      <Icon size={14} color={colors[look.color]} strokeWidth={2} />
      <AppText variant="caption" style={{ color: colors[look.color] }}>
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