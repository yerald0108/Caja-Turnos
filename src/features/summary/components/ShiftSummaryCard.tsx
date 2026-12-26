import { StyleSheet } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import { marginPercent } from '@/domain/profit';
import type { ShiftSummary } from '@/domain/shift-summary';
import { formatCurrency, formatPercent } from '@/lib/format';
import { spacing } from '@/theme';

type Props = { summary: ShiftSummary };

export function ShiftSummaryCard({ summary }: Props) {
  const margin = marginPercent(summary.netProfit, summary.salesTotal);
  const voided =
    summary.voidedCount > 0
      ? ` · ${summary.voidedCount} ${summary.voidedCount === 1 ? 'anulada' : 'anuladas'}`
      : '';

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Ventas y ganancia</AppText>

      <ValueRow
        label="Total vendido"
        value={formatCurrency(summary.salesTotal)}
        hint={`${summary.salesCount} ${summary.salesCount === 1 ? 'venta cobrada' : 'ventas cobradas'}${voided}`}
        strong
      />
      <ValueRow label="En efectivo" value={formatCurrency(summary.cashSales)} />
      <ValueRow label="Por transferencia" value={formatCurrency(summary.transferSales)} />

      <Divider />
      <ValueRow label="Costo de lo vendido" value={`- ${formatCurrency(summary.costOfSales)}`} />
      <ValueRow label="Ganancia bruta" value={formatCurrency(summary.grossProfit)} />
      <ValueRow label="Mermas" value={`- ${formatCurrency(summary.wasteCost)}`} />

      <Divider />
      <ValueRow
        label="Ganancia neta"
        value={formatCurrency(summary.netProfit)}
        valueTone={summary.netProfit < 0 ? 'danger' : 'default'}
        hint={summary.salesTotal > 0 ? `Margen ${formatPercent(margin)}` : undefined}
        strong
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});