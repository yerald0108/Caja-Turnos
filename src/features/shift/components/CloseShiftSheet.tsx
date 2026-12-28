import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Eraser } from 'lucide-react-native';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { ValueRow } from '@/components/ui/ValueRow';
import type { TransferEvidenceEntry } from '@/domain/models/evidence';
import type { ShiftSummary } from '@/domain/shift-summary';
import { ProductCountFlow } from '@/features/product-count/components/ProductCountFlow';
import { useCloseForm } from '@/features/shift/hooks/useCloseForm';
import { useClosedShiftStore } from '@/features/shift/store/closed-shift.store';
import { useShiftStore } from '@/features/shift/store/shift.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { loadShiftTransfers } from '@/services/evidence.service';
import { closeShift } from '@/services/shift.service';
import { spacing, useTheme } from '@/theme';
import { BillCounter } from './BillCounter';
import { CashTotalBar } from './CashTotalBar';
import { CurrencyFields } from './CurrencyFields';
import { ReconciliationBadge } from './ReconciliationBadge';
import { TransferEvidenceCarousel } from './TransferEvidenceCarousel';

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
          useClosedShiftStore.getState().show(shiftId);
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
  const { colors } = useTheme();
  const form = useCloseForm(summary);
  const { cash, texts, setters, opening, extra, usd, eur, transfers } = form;
  const [saving, setSaving] = useState(false);
  const [transferEntries, setTransferEntries] = useState<TransferEvidenceEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    loadShiftTransfers(shiftId)
      .then((entries) => {
        if (!cancelled) {
          setTransferEntries(entries);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [shiftId]);

  const openingError = opening.ok
    ? undefined
    : opening.reason === 'empty'
      ? 'Escribe el fondo inicial (usa 0 si estaba vacía)'
      : 'Escribe un monto entero, sin decimales';
  const extraError = extra.ok
    ? undefined
    : extra.reason === 'invalid'
      ? 'Escribe un monto entero, sin decimales'
      : `No puede ser mayor que el efectivo esperado (${formatCurrency(Math.max(0, form.expected))})`;
  const transfersError = transfers.ok ? undefined : 'Escribe un monto entero, sin decimales';

  const openingChanged = opening.ok && opening.amount !== summary.openingCash;
  const showTransfers = summary.transferSales > 0 || transferEntries.length > 0;
  const withEvidence = transferEntries.filter((entry) => entry.photoUri !== null).length;

  const performClose = async () => {
    if (!form.closeInput) {
      return;
    }
    setSaving(true);
    try {
      const closed = await closeShift(shiftId, form.closeInput);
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

  /** Siempre pide confirmación: cerrar un turno no se puede deshacer. */
  const submit = async () => {
    haptics.warning();

    const lines = ['Después de cerrarlo ya no podrás agregar ventas ni cambiar sus datos.'];
    if (form.result.status === 'short') {
      lines.push(`La caja no cuadra: faltan ${formatCurrency(form.result.amount)}.`);
    } else if (form.result.status === 'over') {
      lines.push(`La caja no cuadra: sobran ${formatCurrency(form.result.amount)}.`);
    } else if (cash.bills === 0) {
      lines.push('No contaste billetes: la caja se cerrará con 0 CUP contados.');
    }
    if (form.productCount === null) {
      lines.push('No hiciste el conteo de productos.');
    }

    const confirmed = await confirmDialog({
      title: '¿Cerrar el turno?',
      message: lines.join('\n\n'),
      confirmLabel: 'Sí, cerrar turno',
      cancelLabel: 'Todavía no',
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
        'Se borrarán el conteo de billetes, el conteo de productos, los retiros, los dólares, los euros y las transferencias recibidas que escribiste. El fondo inicial y las tasas de cambio no cambian.',
      confirmLabel: 'Limpiar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }
    form.clear();
    haptics.tap();
  };

  return (
    <View style={styles.fill}>
      <CashTotalBar
        label="Efectivo contado"
        total={cash.total}
        bills={cash.bills}
        hint={`esperado ${formatCurrency(form.expected)}`}
      />

      {form.negativeExpected ? (
        <Badge
          tone="danger"
          label="El efectivo esperado no puede ser negativo. Revisa el fondo, los retiros y las divisas"
        />
      ) : cash.bills > 0 ? (
        <ReconciliationBadge reconciliation={form.result} context="closing" />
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
          <AppText variant="heading">Datos del turno</AppText>

          <TextField
            inSheet
            label="Fondo inicial"
            placeholder="0"
            value={texts.opening}
            onChangeText={setters.opening}
            error={openingError}
            keyboardType="number-pad"
            suffix="CUP"
            hint="El dinero con el que abriste el turno. Si lo corriges, el efectivo esperado se recalcula."
          />
          {openingChanged ? (
            <Badge
              tone="warning"
              label={`Cambiaste el fondo inicial (antes ${formatCurrency(summary.openingCash)})`}
            />
          ) : null}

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
            value={texts.extra}
            onChangeText={setters.extra}
            error={extraError}
            keyboardType="number-pad"
            suffix="CUP"
            hint="Lo que sacaste de la caja y no registraste. Se guarda como un retiro del turno."
          />
        </View>

        <View style={styles.section}>
          <View style={styles.texts}>
            <AppText variant="heading">Dólares y euros</AppText>
            <AppText variant="caption" tone="secondary">
              Si algún cliente pagó con dólares o euros, anota cuántos y la tasa de cambio de hoy.
              Su valor en CUP se descuenta del efectivo que debe haber en la caja.
            </AppText>
          </View>

          <CurrencyFields
            title="Dólares"
            code="USD"
            amountText={texts.usd}
            rateText={texts.usdRate}
            onAmountChange={setters.usd}
            onRateChange={setters.usdRate}
            result={usd}
          />
          <CurrencyFields
            title="Euros"
            code="EUR"
            amountText={texts.eur}
            rateText={texts.eurRate}
            onAmountChange={setters.eur}
            onRateChange={setters.eurRate}
            result={eur}
          />

          {form.foreignCup > 0 ? (
            <Badge
              tone="warning"
              label={`Se descuentan ${formatCurrency(form.foreignCup)} del efectivo esperado`}
            />
          ) : null}
        </View>

        {showTransfers ? (
          <View style={styles.section}>
            <View style={styles.texts}>
              <AppText variant="heading">Transferencias del turno</AppText>
              <AppText variant="caption" tone="secondary">
                {transferEntries.length > 0
                  ? `${transferEntries.length} ${transferEntries.length === 1 ? 'transferencia' : 'transferencias'} · ${withEvidence} con evidencia`
                  : 'Sin transferencias en este turno'}
              </AppText>
            </View>

            <ValueRow
              label="Transferencias esperadas"
              value={formatCurrency(summary.transferSales)}
              hint="Lo que debería haber entrado a tu cuenta"
              strong
            />

            <TextField
              inSheet
              label="Transferencias recibidas (opcional)"
              placeholder="0"
              value={texts.transfers}
              onChangeText={setters.transfers}
              error={transfersError}
              keyboardType="number-pad"
              suffix="CUP"
              hint="Lo que ves en tu cuenta. La app comprueba si coincide."
            />
            {form.transfersCheck ? (
              <ReconciliationBadge reconciliation={form.transfersCheck} context="transfers" />
            ) : null}

            <TransferEvidenceCarousel entries={transferEntries} />
          </View>
        ) : null}

        <ProductCountFlow
          key={form.clearVersion}
          kind="closing"
          shiftId={shiftId}
          value={form.productCount}
          onChange={form.setProductCount}
        />

        <View style={styles.section}>
          <View style={styles.header}>
            <AppText variant="heading">Contar billetes</AppText>
            <AppText variant="caption" tone="muted">
              De mayor a menor
            </AppText>
          </View>
          <BillCounter counts={cash.counts} onSet={cash.setQuantity} onAdjust={cash.adjust} />
        </View>
      </BottomSheetScrollView>

      <View style={[styles.actions, { borderTopColor: colors.border }]}>
        <Button
          label="Limpiar"
          icon={Eraser}
          variant="secondary"
          fullWidth={false}
          disabled={!form.hasInput || saving}
          onPress={() => {
            void clearFields();
          }}
          style={styles.clearButton}
        />
        <Button
          label="Cerrar turno"
          fullWidth={false}
          loading={saving}
          disabled={form.closeInput === null}
          onPress={() => {
            void submit();
          }}
          style={styles.closeButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.xxl, paddingBottom: spacing.lg },
  section: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rows: { gap: spacing.md },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  clearButton: { flex: 1 },
  closeButton: { flex: 2 },
});