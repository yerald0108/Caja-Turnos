import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useRef, useState, type RefObject } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { reconcile } from '@/domain/cash-reconciliation';
import { useCashCount } from '@/features/shift/hooks/useCashCount';
import { useShiftStore } from '@/features/shift/store/shift.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { closeShift } from '@/services/shift.service';
import { spacing } from '@/theme';
import { BillCounter } from './BillCounter';
import { CashTotalBar } from './CashTotalBar';
import { ReconciliationBadge } from './ReconciliationBadge';
import { toast } from '@/components/toast/toast';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  shiftId: string;
  /** Efectivo que debería haber en la caja según el sistema. */
  expectedCash: number;
};

export function CloseShiftSheet({ sheetRef, shiftId, expectedCash }: Props) {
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
        expectedCash={expectedCash}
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
  expectedCash: number;
  onClosed: () => void;
};

function CloseShiftContent({ shiftId, expectedCash, onClosed }: ContentProps) {
  const { counts, total, bills, setQuantity, adjust } = useCashCount();
  const [saving, setSaving] = useState(false);

  const result = reconcile(expectedCash, total);

  const performClose = async () => {
    setSaving(true);
    try {
      const closed = await closeShift(shiftId, counts);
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

  return (
    <View style={styles.fill}>
      <CashTotalBar
        label="Efectivo contado"
        total={total}
        bills={bills}
        hint={`esperado ${formatCurrency(expectedCash)}`}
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
        <BillCounter counts={counts} onSet={setQuantity} onAdjust={adjust} />
      </BottomSheetScrollView>

      <Button
        label="Cerrar turno"
        loading={saving}
        onPress={() => {
          void submit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: spacing.md },
  scroll: { paddingBottom: spacing.lg },
});