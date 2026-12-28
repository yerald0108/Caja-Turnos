import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Eraser } from 'lucide-react-native';
import { useRef, useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ReadOnlyField } from '@/components/ui/ReadOnlyField';
import { TextField } from '@/components/ui/TextField';
import { ValueRow } from '@/components/ui/ValueRow';
import { emptyCounts } from '@/domain/cash-count';
import { reconcile } from '@/domain/cash-reconciliation';
import { expectedAtClose, parseExtraWithdrawal } from '@/domain/shift-close';
import type { ShiftSummary } from '@/domain/shift-summary';
import { useCashCount } from '@/features/shift/hooks/useCashCount';
import { useShiftStore } from '@/features/shift/store/shift.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { closeShift } from '@/services/shift.service';
import { spacing } from '@/theme';
import { BillCounter } from './BillCounter';
import { CashTotalBar } from './CashTotalBar';
import { ReconciliationBadge } from './ReconciliationBadge';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  shiftId: string;
  /** Resumen del turno en este momento. De aquí salen los datos del efectivo esperado. */
  summary: ShiftSummary;
};

export function CloseShiftSheet({ sheetRef, shiftId, summary }: Props) {
  const wasClosed = useRef(false);

  return (
    <AppSheet
      ref={sheetRef}
      title="Cerrar turno"
      snapPoints={['92%']}
      scrollable
      onDismiss={() => {
        // El turno se marca como cerrado al terminar de cerrar la hoja, para que la pantalla no cambie con la hoja a medias.
        if (wasClosed.current) {
          wasClosed.current = false;
          useShiftStore.getState().setShift(null);
        }
      }}
    >
      <CloseShiftContent
        shiftId={shiftId}
        summary={summary}
        onClosed={() => {
          wasClosed.current = true;
          sheetRef.current?.dismiss();
        }}
      />
    </AppSheet>
  );
}

type ContentProps = {
  shiftId: string;
  summary: ShiftSummary;
  onClosed: () => void;
};

function CloseShiftContent({ shiftId, summary, onClosed }: ContentProps) {
  const { counts, total, bills, setQuantity, adjust, replace } = useCashCount();
  const [extraText, setExtraText] = useState('');
  const [saving, setSaving] = useState(false);

  const extra = parseExtraWithdrawal(extraText, summary.expectedCash);
  const extraAmount = extra.ok ? extra.amount : 0;
  const extraError = extra.ok
    ? undefined
    : extra.reason === 'invalid'
      ? 'Escribe un monto entero, sin decimales'
      : `No puede ser mayor que el efectivo esperado (${formatCurrency(summary.expectedCash)})`;

  const expected = expectedAtClose({
    openingCash: summary.openingCash,
    cashSales: summary.cashSales,
    cashIn: summary.cashIn,
    cashOut: summary.cashOut,
    extraWithdrawal: extraAmount,
  });
  const result = reconcile(expected, total);
  const hasInput = bills > 0 || extraText.trim() !== '';

  const performClose = async () => {
    setSaving(true);
    try {
      const closed = await closeShift(shiftId, { counts, extraWithdrawal: extraAmount });
      haptics.success();
      const { status, amount } = closed.reconciliation;
      const detail =
        status === 'balanced'
          ? 'La caja cuadró'
          : status === 'short'
            ? `Faltaron ${formatCurrency(amount)}`
            : `Sobraron ${formatCurrency(amount)}`;
      (status === 'balanced' ? toast.success : toast.warning)('Turno cerrado', detail);
      onClosed();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo cerrar el turno',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    if (result.status === 'balanced') {
      await performClose();
      return;
    }

    haptics.warning();
    const detail =
      result.status === 'short'
        ? `Faltan ${formatCurrency(result.amount)} en la caja.`
        : `Sobran ${formatCurrency(result.amount)} en la caja.`;

    const confirmed = await confirmDialog({
      title: 'La caja no cuadra',
      message: `${detail} ¿Cerrar el turno de todos modos?`,
      confirmLabel: 'Cerrar turno',
      cancelLabel: 'Revisar conteo',
      tone: 'warning',
    });
    if (confirmed) {
      await performClose();
    }
  };

  const clearFields = async () => {
    const confirmed = await confirmDialog({
      title: 'Limpiar campos',
      message:
        'Se borrarán el conteo de billetes y los retiros que escribiste. El fondo inicial no cambia.',
      confirmLabel: 'Limpiar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    replace(emptyCounts());
    setExtraText('');
    haptics.tap();
  };

  return (
    <View style={styles.fill}>
      <CashTotalBar
        label="Efectivo contado"
        total={total}
        bills={bills}
        hint={`esperado ${formatCurrency(expected)}`}
      />

      {bills > 0 ? (
        <ReconciliationBadge reconciliation={result} context="closing" />
      ) : (
        <AppText variant="caption" tone="muted">
          Cuenta los billetes para comprobar si la caja cuadra.
        </AppText>
      )}

      <BottomSheetScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="heading">Datos del turno</AppText>
            <Button
              label="Limpiar campos"
              icon={Eraser}
              variant="ghost"
              size="md"
              fullWidth={false}
              disabled={!hasInput}
              onPress={() => {
                void clearFields();
              }}
            />
          </View>

          <ReadOnlyField
            label="Fondo inicial"
            value={formatCurrency(summary.openingCash)}
            hint="El dinero con el que abriste el turno"
          />

          <View style={styles.rows}>
            <ValueRow label="Ventas en efectivo" value={`+ ${formatCurrency(summary.cashSales)}`} />
            <ValueRow label="Entradas de caja" value={`+ ${formatCurrency(summary.cashIn)}`} />
            <ValueRow
              label="Retiros y pagos ya registrados"
              value={`- ${formatCurrency(summary.cashOut)}`}
            />
          </View>

          <TextField
            inSheet
            label="Otros retiros o pagos en efectivo"
            placeholder="0"
            value={extraText}
            onChangeText={setExtraText}
            error={extraError}
            keyboardType="number-pad"
            suffix="CUP"
            hint="Lo que sacaste de la caja y no registraste. Se guarda como un retiro del turno."
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="heading">Contar billetes</AppText>
            <AppText variant="caption" tone="muted">
              De mayor a menor
            </AppText>
          </View>
          <BillCounter counts={counts} onSet={setQuantity} onAdjust={adjust} />
        </View>
      </BottomSheetScrollView>

      <Button
        label="Cerrar turno"
        loading={saving}
        disabled={!extra.ok}
        onPress={() => {
          void submit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.xxl, paddingBottom: spacing.lg },
  section: { gap: spacing.lg },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rows: { gap: spacing.md },
});