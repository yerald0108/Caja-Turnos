import { ArrowLeftRight, Lock } from 'lucide-react-native';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import { Spinner } from '@/components/ui/Spinner';
import type { Shift } from '@/domain/models/shift';
import { ShiftSalesSection } from '@/features/sales/components/ShiftSalesSection';
import { ShiftComparisonCard } from '@/features/summary/components/ShiftComparisonCard';
import { ShiftReportSections } from '@/features/summary/components/ShiftReportSections';
import { ShiftSummaryCard } from '@/features/summary/components/ShiftSummaryCard';
import { useShiftSummary } from '@/features/summary/hooks/useShiftSummary';
import { formatDate, formatTime } from '@/lib/date';
import { formatCurrency } from '@/lib/format';
import { spacing, useTheme } from '@/theme';
import { CashMovementList } from './CashMovementList';
import { CashMovementSheet } from './CashMovementSheet';
import { CloseShiftSheet } from './CloseShiftSheet';

type Props = { shift: Shift };

export function ShiftPanel({ shift }: Props) {
  const { snapshot, error, reload } = useShiftSummary(shift.id);
  const movementSheet = useRef<AppSheetHandle>(null);
  const closeSheet = useRef<AppSheetHandle>(null);
  const { colors } = useTheme();

  if (error) {
    return (
      <View style={styles.message}>
        <Card style={styles.card}>
          <AppText variant="heading">No se pudo cargar el resumen</AppText>
          <AppText tone="secondary">{error}</AppText>
          <Button label="Reintentar" variant="secondary" size="md" onPress={() => void reload()} />
        </Card>
      </View>
    );
  }

  if (!snapshot) {
    return (
      <View style={styles.center}>
        <Spinner />
      </View>
    );
  }

  const { summary, movements } = snapshot;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="heading">Turno abierto</AppText>
            <Badge label={`Desde ${formatTime(shift.openedAt)}`} tone="success" />
          </View>
          <AppText variant="caption" tone="muted">
            {formatDate(shift.openedAt)}
          </AppText>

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
      </ScrollView>

      <View
        style={[
          styles.bar,
          { backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <Button label="Cerrar turno" icon={Lock} onPress={() => closeSheet.current?.present()} />
      </View>

      <CashMovementSheet
        sheetRef={movementSheet}
        shiftId={shift.id}
        onSaved={() => {
          void reload();
        }}
      />
      <CloseShiftSheet sheetRef={closeSheet} shiftId={shift.id} summary={summary} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { gap: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xl },
  card: { gap: spacing.md },
  message: { flex: 1, paddingTop: spacing.xl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: {
    marginHorizontal: -spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});