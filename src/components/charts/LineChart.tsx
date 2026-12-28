import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { niceCeiling } from '@/domain/chart';
import { fonts, useTheme } from '@/theme';

export type LineDatum = { label: string; value: number };

type Props = {
  data: readonly LineDatum[];
  height?: number;
  formatValue?: (value: number) => string;
};

const TOP = 18;
const LABEL_HEIGHT = 22;
const INSET = 10;

export function LineChart({ data, height = 170, formatValue = (value) => String(value) }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const max = niceCeiling(Math.max(0, ...data.map((datum) => datum.value)));
  const plotHeight = height - TOP - LABEL_HEIGHT;
  const baseline = TOP + plotHeight;
  const innerWidth = Math.max(0, width - INSET * 2);
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));

  const points = data.map((datum, position) => ({
    x: data.length === 1 ? width / 2 : INSET + (position * innerWidth) / (data.length - 1),
    y: baseline - (datum.value / max) * plotHeight,
    label: datum.label,
  }));

  const line = points
    .map((point, position) => `${position === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');
  const first = points[0];
  const last = points[points.length - 1];
  const area =
    first && last
      ? `${line} L${last.x.toFixed(1)} ${baseline} L${first.x.toFixed(1)} ${baseline} Z`
      : '';

  return (
    <View style={{ height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && points.length > 0 ? (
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

          <Path d={area} fill={colors.accent} fillOpacity={0.14} />
          <Path
            d={line}
            fill="none"
            stroke={colors.primary}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {points.map((point, position) => (
            <G key={`${point.label}-${position}`}>
              {data.length <= 16 ? (
                <Circle
                  cx={point.x}
                  cy={point.y}
                  r={3.5}
                  fill={colors.surface}
                  stroke={colors.primary}
                  strokeWidth={2}
                />
              ) : null}
              {position % labelEvery === 0 ? (
                <SvgText
                  x={point.x}
                  y={height - 6}
                  fontSize={10}
                  textAnchor="middle"
                  fill={colors.textMuted}
                  fontFamily={fonts.medium}
                >
                  {point.label}
                </SvgText>
              ) : null}
            </G>
          ))}
        </Svg>
      ) : null}
    </View>
  );
}