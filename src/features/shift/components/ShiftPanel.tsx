import { ArrowLeftRight, Lock } from 'lucide-react-native';
import { useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import { reconcile } from '@/domain/cash-reconciliation';
import type { Shift } from '@/domain/models/shift';
import { ShiftSalesSection } from '@/features/sales/components/ShiftSalesSection';
import { ShiftComparisonCard } from '@/features/summary/components/ShiftComparisonCard';
import { ShiftReportSections } from '@/features/summary/components/ShiftReportSections';
import { ShiftSummaryCard } from '@/features/summary/components/ShiftSummaryCard';
import { useShiftSummary } from '@/features/summary/hooks/useShiftSummary';
import { formatDate, formatTime } from '@/lib/date';
import { formatCurrency } from '@/lib/format';
import { colors, spacing } from '@/theme';
import { CashMovementList } from './CashMovementList';
import { CashMovementSheet } from './CashMovementSheet';
import { CloseShiftSheet } from './CloseShiftSheet';

type Props = { shift: Shift };

export function ShiftPanel({ shift }: Props) {
  const { snapshot, error, reload } = useShiftSummary(shift.id);
  const movementSheet = useRef<AppSheetHandle>(null);
  const closeSheet = useRef<AppSheetHandle>(null);

  if (error) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">No se pudo cargar el resumen</AppText>
        <AppText tone="secondary">{error}</AppText>
        <Button label="Reintentar" variant="secondary" size="md" onPress={() => void reload()} />
      </Card>
    );
  }

  if (!snapshot) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const { summary, movements } = snapshot;
  const openingDifference =
    shift.previousClosingCash === null
      ? null
      : reconcile(shift.previousClosingCash, shift.openingCash);

  return (
    <>
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="heading">Turno abierto</AppText>
          <Badge label={`Desde ${formatTime(shift.openedAt)}`} tone="success" />
        </View>
        <AppText variant="caption" tone="muted">
          {formatDate(shift.openedAt)}
        </AppText>

        {openingDifference && openingDifference.status !== 'balanced' ? (
          <Badge
            tone="warning"
            label={
              openingDifference.status === 'short'
                ? `Abrió con ${formatCurrency(openingDifference.amount)} menos que el cierre anterior`
                : `Abrió con ${formatCurrency(openingDifference.amount)} más que el cierre anterior`
            }
          />
        ) : null}

        <Divider />
        <ValueRow label="Caja inicial" value={formatCurrency(summary.openingCash)} />
        <ValueRow label="Ventas en efectivo" value={`+ ${formatCurrency(summary.cashSales)}`} />
        <ValueRow label="Entradas de caja" value={`+ ${formatCurrency(summary.cashIn)}`} />
        <ValueRow label="Salidas de caja" value={`- ${formatCurrency(summary.cashOut)}`} />
        <Divider />
        <ValueRow label="Efectivo esperado" value={formatCurrency(summary.expectedCash)} strong />
        {summary.transferSales > 0 ? (
          <ValueRow
            label="Transferencia esperada"
            value={formatCurrency(summary.transferSales)}
            hint="Ventas cobradas por transferencia en este turno"
            strong
          />
        ) : null}
      </Card>

      <ShiftSummaryCard summary={summary} />

      <Button
        label="Registrar movimiento de caja"
        icon={ArrowLeftRight}
        variant="secondary"
        onPress={() => movementSheet.current?.present()}
      />

      <ShiftComparisonCard current={summary} />

      <ShiftReportSections shiftId={shift.id} />

      <ShiftSalesSection shiftId={shift.id} />

      <CashMovementList movements={movements} />

      <Button label="Cerrar turno" icon={Lock} onPress={() => closeSheet.current?.present()} />

      <CashMovementSheet
        sheetRef={movementSheet}
        shiftId={shift.id}
        onSaved={() => {
          void reload();
        }}
      />
      <CloseShiftSheet
        sheetRef={closeSheet}
        shiftId={shift.id}
        expectedCash={summary.expectedCash}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  center: { paddingVertical: spacing.huge, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});