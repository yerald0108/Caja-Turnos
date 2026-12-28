import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { percentShares } from '@/domain/statistics';
import { spacing, useTheme } from '@/theme';

export type DonutSegment = { label: string; value: number; color: string };

type Props = {
  segments: readonly DonutSegment[];
  centerLabel: string;
  centerValue: string;
  formatValue: (value: number) => string;
};

const SIZE = 168;
const STROKE = 26;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DonutChart({ segments, centerLabel, centerValue, formatValue }: Props) {
  const { colors } = useTheme();
  const visible = segments.filter((segment) => segment.value > 0);
  const total = visible.reduce((sum, segment) => sum + segment.value, 0);
  if (total <= 0) {
    return null;
  }

  const shares = percentShares(visible.map((segment) => segment.value));
  const arcs: { segment: DonutSegment; length: number; offset: number }[] = [];
  let offset = 0;
  for (const segment of visible) {
    const length = (segment.value / total) * CIRCUMFERENCE;
    arcs.push({ segment, length, offset });
    offset += length;
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.chart}>
        <Svg width={SIZE} height={SIZE}>
          <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.surfaceMuted}
              strokeWidth={STROKE}
              fill="none"
            />
            {arcs.map((arc) => (
              <Circle
                key={arc.segment.label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={arc.segment.color}
                strokeWidth={STROKE}
                fill="none"
                strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                strokeDashoffset={-arc.offset}
              />
            ))}
          </G>
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <AppText variant="caption" tone="secondary">
            {centerLabel}
          </AppText>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {centerValue}
          </AppText>
        </View>
      </View>

      <View style={styles.legend}>
        {visible.map((segment, position) => (
          <View key={segment.label} style={styles.legendRow}>
            <View style={[styles.dot, { backgroundColor: segment.color }]} />
            <AppText numberOfLines={1} style={styles.legendLabel}>
              {segment.label}
            </AppText>
            <AppText variant="bodyStrong">{formatValue(segment.value)}</AppText>
            <AppText variant="caption" tone="secondary" style={styles.percent}>
              {`${shares[position]}%`}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xl },
  chart: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center', maxWidth: SIZE - STROKE * 2 - 8 },
  legend: { alignSelf: 'stretch', gap: spacing.md },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dot: { width: 12, height: 12, borderRadius: 6 },
  legendLabel: { flex: 1 },
  percent: { width: 40, textAlign: 'right' },
});