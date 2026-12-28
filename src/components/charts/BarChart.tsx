import { useState } from 'react';
import { View } from 'react-native';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { niceCeiling } from '@/domain/chart';
import { fonts, useTheme } from '@/theme';

export type BarDatum = { label: string; value: number; highlight?: boolean };

type Props = {
  data: readonly BarDatum[];
  height?: number;
  formatValue?: (value: number) => string;
  /** Muestra una etiqueta cada tantas barras. */
  labelEvery?: number;
  /** Escribe el valor encima de cada barra. Solo conviene con pocas barras. */
  showValues?: boolean;
};

const TOP = 18;
const LABEL_HEIGHT = 22;

export function BarChart({
  data,
  height = 170,
  formatValue = (value) => String(value),
  labelEvery = 1,
  showValues = false,
}: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const max = niceCeiling(Math.max(0, ...data.map((datum) => datum.value)));
  const plotHeight = height - TOP - LABEL_HEIGHT;
  const baseline = TOP + plotHeight;
  const gap = data.length > 16 ? 3 : 8;
  const barWidth =
    width > 0 && data.length > 0
      ? Math.max(2, (width - gap * (data.length - 1)) / data.length)
      : 0;

  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          {[0, 0.5, 1].map((fraction) => {
            const y = baseline - plotHeight * fraction;
            return (
              <Line
                key={fraction}
                x1={0}
                x2={width}
                y1={y}
                y2={y}
                stroke={colors.border}
                strokeWidth={1}
                strokeDasharray={fraction === 0 ? undefined : '4 4'}
              />
            );
          })}
          <SvgText
            x={0}
            y={TOP - 6}
            fontSize={10}
            fill={colors.textMuted}
            fontFamily={fonts.medium}
          >
            {formatValue(max)}
          </SvgText>

          {data.map((datum, position) => {
            const barHeight = (datum.value / max) * plotHeight;
            const x = position * (barWidth + gap);
            return (
              <G key={`${datum.label}-${position}`}>
                <Rect
                  x={x}
                  y={baseline - barHeight}
                  width={barWidth}
                  height={barHeight}
                  rx={Math.min(4, barWidth / 2)}
                  fill={datum.highlight ? colors.primary : colors.accentSoft}
                />
                {showValues && datum.value > 0 ? (
                  <SvgText
                    x={x + barWidth / 2}
                    y={baseline - barHeight - 4}
                    fontSize={10}
                    textAnchor="middle"
                    fill={colors.textSecondary}
                    fontFamily={fonts.semibold}
                  >
                    {formatValue(datum.value)}
                  </SvgText>
                ) : null}
                {position % labelEvery === 0 ? (
                  <SvgText
                    x={x + barWidth / 2}
                    y={height - 6}
                    fontSize={10}
                    textAnchor="middle"
                    fill={datum.highlight ? colors.text : colors.textMuted}
                    fontFamily={datum.highlight ? fonts.semibold : fonts.medium}
                  >
                    {datum.label}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
        </Svg>
      ) : null}
    </View>
  );
}