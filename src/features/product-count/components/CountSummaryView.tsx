import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import type { ProductCountLine } from '@/domain/models/product-count';
import {
  countStatus,
  lineDifference,
  sortCountLines,
  summarizeCount,
} from '@/domain/product-count';
import { formatQuantity } from '@/lib/format';
import { spacing } from '@/theme';
import { CountStats as CountStatsRow } from './CountStats';
import { CountStatusBadge } from './CountStatusBadge';

type Props = {
  lines: readonly ProductCountLine[];
  /** Muestra lo que había al empezar y lo vendido. Solo tiene sentido en el conteo de cierre. */
  showSold: boolean;
};

export function CountSummaryView({ lines, showSold }: Props) {
  const summary = summarizeCount(lines);
  const sorted = sortCountLines(lines);

  return (
    <View style={styles.wrap}>
      <CountStatsRow summary={summary} />
      <AppText variant="caption" tone="muted">
        {`${summary.total} ${summary.total === 1 ? 'producto' : 'productos'} · ${summary.counted} contados`}
      </AppText>

      {sorted.length === 0 ? (
        <AppText tone="secondary">No había productos para contar.</AppText>
      ) : (
        sorted.map((line, position) => (
          <View key={line.productId}>
            {position > 0 ? <Divider /> : null}
            <LineRow line={line} showSold={showSold} />
          </View>
        ))
      )}
    </View>
  );
}

function signed(milli: number): string {
  return `${milli > 0 ? '+' : milli < 0 ? '-' : ''}${formatQuantity(Math.abs(milli))}`;
}

function LineRow({ line, showSold }: { line: ProductCountLine; showSold: boolean }) {
  const status = countStatus(line.expectedMilli, line.countedMilli);
  const difference = lineDifference(line) ?? 0;
  const counted = line.countedMilli === null ? '—' : formatQuantity(line.countedMilli);

  return (
    <View style={styles.line}>
      <View style={styles.top}>
        <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
          {line.productName}
        </AppText>
        <CountStatusBadge status={status} differenceMilli={difference} unit={line.baseUnit} />
      </View>
      <AppText variant="caption" tone="secondary">
        {`Debería haber ${formatQuantity(line.expectedMilli)} · Contado ${counted} ${line.baseUnit}`}
      </AppText>
      {showSold ? (
        <AppText variant="caption" tone="muted">
          {`Al empezar ${formatQuantity(line.startMilli)} · Vendidos ${formatQuantity(line.soldMilli)}${
            line.otherMilli !== 0 ? ` · Otros ${signed(line.otherMilli)}` : ''
          }`}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  line: { gap: spacing.xs, paddingVertical: spacing.xs },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { flex: 1 },
});