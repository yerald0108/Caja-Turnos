import { StyleSheet } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import { reconcile } from '@/domain/cash-reconciliation';
import type { Shift } from '@/domain/models/shift';
import type { ShiftSummary } from '@/domain/shift-summary';
import { formatCurrency } from '@/lib/format';
import { spacing } from '@/theme';
import { ReconciliationBadge } from './ReconciliationBadge';

type Props = { shift: Shift; summary: ShiftSummary };

/** Efectivo esperado contra contado de un turno cerrado. No muestra nada si el turno sigue abierto. */
export function ShiftCashCard({ shift, summary }: Props) {
  if (shift.status !== 'closed' || shift.expectedCash === null || shift.countedCash === null) {
    return null;
  }

  const closing = reconcile(shift.expectedCash, shift.countedCash);
  const opening =
    shift.previousClosingCash === null
      ? null
      : reconcile(shift.previousClosingCash, shift.openingCash);

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Caja</AppText>

      {opening && opening.status !== 'balanced' ? (
        <Badge
          tone="warning"
          label={
            opening.status === 'short'
              ? `Abrió con ${formatCurrency(opening.amount)} menos que el cierre anterior`
              : `Abrió con ${formatCurrency(opening.amount)} más que el cierre anterior`
          }
        />
      ) : null}

      <ValueRow label="Caja inicial" value={formatCurrency(summary.openingCash)} />
      <ValueRow label="Ventas en efectivo" value={`+ ${formatCurrency(summary.cashSales)}`} />
      <ValueRow label="Entradas de caja" value={`+ ${formatCurrency(summary.cashIn)}`} />
      <ValueRow label="Salidas de caja" value={`- ${formatCurrency(summary.cashOut)}`} />
      <Divider />
      <ValueRow label="Efectivo esperado" value={formatCurrency(shift.expectedCash)} />
      <ValueRow label="Efectivo contado" value={formatCurrency(shift.countedCash)} strong />

      <ReconciliationBadge reconciliation={closing} context="closing" />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});