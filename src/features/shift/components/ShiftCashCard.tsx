import { StyleSheet } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import { reconcile } from '@/domain/cash-reconciliation';
import type { Shift } from '@/domain/models/shift';
import type { ShiftSummary } from '@/domain/shift-summary';
import { formatCurrency, formatMoney } from '@/lib/format';
import { spacing } from '@/theme';
import { ReconciliationBadge } from './ReconciliationBadge';

type Props = { shift: Shift; summary: ShiftSummary };

/** Efectivo esperado contra contado de un turno cerrado. No muestra nada si el turno sigue abierto. */
export function ShiftCashCard({ shift, summary }: Props) {
  if (shift.status !== 'closed' || shift.expectedCash === null || shift.countedCash === null) {
    return null;
  }

  const closing = reconcile(shift.expectedCash, shift.countedCash);
  const hasTransfers = summary.transferSales > 0 || shift.countedTransfers !== null;

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Caja</AppText>

      <ValueRow label="Caja inicial" value={formatCurrency(summary.openingCash)} />
      <ValueRow label="Ventas en efectivo" value={`+ ${formatCurrency(summary.cashSales)}`} />
      <ValueRow label="Entradas de caja" value={`+ ${formatCurrency(summary.cashIn)}`} />
      <ValueRow label="Salidas de caja" value={`- ${formatCurrency(summary.cashOut)}`} />
      {shift.usdAmount > 0 ? (
        <ValueRow
          label="Dólares recogidos"
          hint={`${formatMoney(shift.usdAmount)} USD × ${formatMoney(shift.usdRate)}`}
          value={`- ${formatCurrency(shift.usdAmount * shift.usdRate)}`}
        />
      ) : null}
      {shift.eurAmount > 0 ? (
        <ValueRow
          label="Euros recogidos"
          hint={`${formatMoney(shift.eurAmount)} EUR × ${formatMoney(shift.eurRate)}`}
          value={`- ${formatCurrency(shift.eurAmount * shift.eurRate)}`}
        />
      ) : null}
      <Divider />
      <ValueRow label="Efectivo esperado" value={formatCurrency(shift.expectedCash)} />
      <ValueRow label="Efectivo contado" value={formatCurrency(shift.countedCash)} strong />

      <ReconciliationBadge reconciliation={closing} context="closing" />

      {hasTransfers ? (
        <>
          <Divider />
          <ValueRow label="Transferencias esperadas" value={formatCurrency(summary.transferSales)} />
          {shift.countedTransfers !== null ? (
            <>
              <ValueRow
                label="Transferencias recibidas"
                value={formatCurrency(shift.countedTransfers)}
                strong
              />
              <ReconciliationBadge
                reconciliation={reconcile(summary.transferSales, shift.countedTransfers)}
                context="transfers"
              />
            </>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});