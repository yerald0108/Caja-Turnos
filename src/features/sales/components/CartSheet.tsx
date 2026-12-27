import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { CircleCheck, Pause } from 'lucide-react-native';
import { useMemo, useRef, useState, type RefObject } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Divider } from '@/components/ui/Divider';
import { Badge } from '@/components/ui/Badge';
import { calculateChange } from '@/domain/change';
import type { ProductWithPresentations } from '@/domain/models/product';
import { findStockShortages } from '@/domain/sale-totals';
import { parseCashReceived, stockByProduct } from '@/features/sales/cart';
import { useCart } from '@/features/sales/hooks/useCart';
import { useCartStore } from '@/features/sales/store/cart.store';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { completeSale, type CompletedSale } from '@/services/sale.service';
import { colors, radius, spacing } from '@/theme';
import { CartLineRow } from './CartLineRow';
import { PaymentSection } from './PaymentSection';
import { QrSheet } from './QrSheet';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { toast } from '@/components/toast/toast';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  shiftId: string;
  items: ProductWithPresentations[];
  /** Se llama cuando cambian los datos (venta cobrada o error) para recargar el catálogo. */
  onChanged: () => void;
};

export function CartSheet({ sheetRef, shiftId, items, onChanged }: Props) {
  const qrSheet = useRef<AppSheetHandle>(null);

  return (
    <>
      <AppSheet ref={sheetRef} title="Venta actual" snapPoints={['90%']} scrollable>
        <CartContent
          sheetRef={sheetRef}
          shiftId={shiftId}
          items={items}
          onChanged={onChanged}
          onShowQr={() => qrSheet.current?.present()}
        />
      </AppSheet>
      <QrSheet sheetRef={qrSheet} />
    </>
  );
}

type ContentProps = Props & { onShowQr: () => void };

function CartContent({ sheetRef, shiftId, items, onChanged, onShowQr }: ContentProps) {
  const { lines, resolved } = useCart(items);
  const paymentMethod = useCartStore((state) => state.paymentMethod);
  const cashText = useCartStore((state) => state.cashReceivedText);
  const activeHeldId = useCartStore((state) => state.activeHeldId);
  const correction = useCartStore((state) => state.correction);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const setPaymentMethod = useCartStore((state) => state.setPaymentMethod);
  const setCashText = useCartStore((state) => state.setCashReceivedText);

  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<CompletedSale | null>(null);

  const stockPolicy = useSettingsStore((state) => state.stockPolicy);

  const { totals } = resolved;
  const total = totals.total;
  const shortages = useMemo(
    () => findStockShortages(totals.lines, stockByProduct(items, correction)),
    [totals.lines, items, correction],
  );
  const shortProducts = new Set(shortages.map((shortage) => shortage.productId));

  const received = parseCashReceived(cashText);
  const paymentReady =
    paymentMethod === 'transfer' ||
    (received !== null && calculateChange(total, received).ok);
  const canCharge =
    lines.length > 0 && (stockPolicy === 'warn' || shortages.length === 0) && paymentReady;

  const dismiss = () => sheetRef.current?.dismiss();

  const charge = async () => {
    setSaving(true);
    try {
      const result = await completeSale({
        shiftId,
        paymentMethod,
        cashReceived: paymentMethod === 'cash' ? received : null,
        lines,
        heldSaleId: activeHeldId,
        correctingSaleId: correction?.saleId ?? null,
      });
      haptics.success();
      useCartStore.getState().finishSale();
      onChanged();
      setDone(result);
    } catch (error: unknown) {
      haptics.error();
      onChanged();
      void notifyDialog({
        title: 'No se pudo cobrar',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  const pause = () => {
    haptics.tap();
    useCartStore
      .getState()
      .pauseCurrent()
      .then(() => {
        dismiss();
        toast.info('Venta en pausa', 'Puedes retomarla desde Vender');
      })
      .catch(() =>
        notifyDialog({ title: 'No se pudo pausar', message: 'Intenta de nuevo.', tone: 'danger' }),
      );
  };

  const confirmDiscard = async () => {
    const confirmed = await confirmDialog({
      title: 'Descartar venta',
      message: 'Se quitarán todos los productos de esta venta.',
      confirmLabel: 'Descartar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await useCartStore.getState().discardCurrent();
      dismiss();
      toast.info('Venta descartada');
    } catch {
      void notifyDialog({ title: 'No se pudo descartar', message: 'Intenta de nuevo.', tone: 'danger' });
    }
  };

  if (done) {
    return <SaleDone sale={done} onClose={dismiss} />;
  }

  if (lines.length === 0) {
    return (
      <View style={styles.fill}>
        <View style={styles.emptyWrap}>
          <AppText variant="heading">La venta está vacía</AppText>
          <AppText tone="secondary" style={styles.centerText}>
            Agrega productos desde el catálogo para empezar.
          </AppText>
        </View>
        <Button label="Cerrar" variant="secondary" onPress={dismiss} />
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <BottomSheetScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {correction ? (
          <Badge tone="warning" label={`Corrigiendo la venta #${correction.number}`} />
        ) : null}

        <View>
          {totals.lines.map((line, index) => (
            <View key={line.presentationId}>
              {index > 0 ? <Divider /> : null}
              <CartLineRow
                line={line}
                insufficientStock={shortProducts.has(line.productId)}
                onChangeQuantity={setQuantity}
              />
            </View>
          ))}
        </View>

        {shortages.map((shortage) => {
          const unit = items.find((item) => item.id === shortage.productId)?.baseUnit ?? '';
          return (
            <AppText
              key={shortage.productId}
              variant="caption"
              tone={stockPolicy === 'warn' ? 'secondary' : 'danger'}
            >
              {`${shortage.productName}: hay ${formatQuantity(shortage.availableMilli)} ${unit} y la venta necesita ${formatQuantity(shortage.requiredMilli)} ${unit}${stockPolicy === 'warn' ? '. Se venderá igual y el stock quedará en negativo' : ''}`}
            </AppText>
          );
        })}

        <View style={styles.totalRow}>
          <AppText variant="heading">Total</AppText>
          <AppText variant="display">{formatCurrency(total)}</AppText>
        </View>

        <PaymentSection
          total={total}
          method={paymentMethod}
          cashText={cashText}
          onMethodChange={setPaymentMethod}
          onCashTextChange={setCashText}
          onShowQr={onShowQr}
        />

        <Button
          label="Descartar venta"
          variant="ghost"
          size="md"
          onPress={() => {
            void confirmDiscard();
          }}
        />
      </BottomSheetScrollView>

      <View style={styles.actions}>
        <Button
          label="Pausar"
          icon={Pause}
          variant="secondary"
          fullWidth={false}
          disabled={saving}
          onPress={pause}
          style={styles.pauseButton}
        />
        <Button
          label={`Cobrar · ${formatCurrency(total)}`}
          fullWidth={false}
          disabled={!canCharge}
          loading={saving}
          onPress={() => {
            void charge();
          }}
          style={styles.chargeButton}
        />
      </View>
    </View>
  );
}

function SaleDone({ sale, onClose }: { sale: CompletedSale; onClose: () => void }) {
  return (
    <View style={styles.fill}>
      <View style={styles.doneWrap}>
        <View style={styles.doneIcon}>
          <CircleCheck size={40} color={colors.success} strokeWidth={1.75} />
        </View>
        <AppText variant="title">{`Venta #${sale.number} cobrada`}</AppText>
        <AppText variant="price" tone="secondary">
          {formatCurrency(sale.total)}
        </AppText>
        {sale.replacedNumber !== null ? (
          <AppText variant="caption" tone="muted">
            {`Reemplaza la venta #${sale.replacedNumber}, que quedó anulada`}
          </AppText>
        ) : null}

        {sale.change !== null ? (
          <View style={styles.changeBox}>
            <AppText variant="bodyStrong" tone="success">
              {sale.change > 0 ? 'Entrega de vuelto' : 'Sin vuelto'}
            </AppText>
            {sale.change > 0 ? (
              <AppText variant="display" tone="success">
                {formatCurrency(sale.change)}
              </AppText>
            ) : null}
          </View>
        ) : (
          <AppText tone="secondary">Pago por transferencia</AppText>
        )}
      </View>
      <Button label="Listo" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.xl, paddingBottom: spacing.lg },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: spacing.md },
  pauseButton: { flex: 1 },
  chargeButton: { flex: 2 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  centerText: { textAlign: 'center' },
  doneWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  doneIcon: {
    width: 84,
    height: 84,
    borderRadius: radius.pill,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  changeBox: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.successSoft,
  },
});