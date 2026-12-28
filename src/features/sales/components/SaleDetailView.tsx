import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { PAYMENT_METHOD_LABELS } from '@/constants/payment-methods';
import { milliToMoney } from '@/domain/money';
import { useCartStore } from '@/features/sales/store/cart.store';
import { formatDateTime } from '@/lib/date';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { prepareCorrection, type SaleDetail } from '@/services/sale.service';
import { spacing, useTheme } from '@/theme';
import { VoidSaleSheet } from './VoidSaleSheet';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { TransferEvidenceSection } from './TransferEvidenceSection';

type Props = {
  detail: SaleDetail;
  onChanged: () => void;
};

export function SaleDetailView({ detail, onChanged }: Props) {
  const router = useRouter();
    const { colors } = useTheme();
  const voidSheet = useRef<AppSheetHandle>(null);
  const { sale, items, shiftIsOpen, replaces, replacedBy } = detail;

  const voided = sale.status === 'voided';
  const canModify = !voided && shiftIsOpen;
  const profit = sale.total - milliToMoney(sale.totalCostMilli);

  const askCorrection = async () => {
    try {
      const draft = await prepareCorrection(sale.id);

      if (draft.lines.length === 0) {
        await notifyDialog({
          title: 'No se puede corregir',
          message: 'Los productos de esta venta ya no están disponibles. Puedes anularla.',
          tone: 'warning',
        });
        return;
      }

      const droppedNote =
        draft.dropped.length > 0
          ? `\n\nNo se copiarán porque ya no están disponibles: ${draft.dropped.join(', ')}.`
          : '';

      const confirmed = await confirmDialog({
        title: `Corregir venta #${sale.number}`,
        message: `Se abrirá una venta nueva con los mismos productos para que la edites. La venta #${sale.number} se anulará cuando cobres la corrección.${droppedNote}`,
        confirmLabel: 'Continuar',
      });
      if (!confirmed) {
        return;
      }

      try {
        await useCartStore.getState().startCorrection(draft);
        haptics.success();
        router.dismissTo('/sell');
      } catch {
        void notifyDialog({
          title: 'No se pudo iniciar la corrección',
          message: 'Intenta de nuevo.',
          tone: 'danger',
        });
      }
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se puede corregir',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.badges}>
          <Badge label={voided ? 'Anulada' : 'Cobrada'} tone={voided ? 'danger' : 'success'} />
          <Badge label={PAYMENT_METHOD_LABELS[sale.paymentMethod]} />
        </View>

        {voided ? (
          <Card style={[styles.warning, { borderColor: colors.border }]}>
            <AppText variant="bodyStrong" tone="danger">
              {replacedBy ? `Corregida por la venta #${replacedBy.number}` : 'Venta anulada'}
            </AppText>
            {sale.voidedAt !== null ? (
              <AppText variant="caption" tone="secondary">
                {formatDateTime(sale.voidedAt)}
              </AppText>
            ) : null}
            <AppText tone="secondary">
              {sale.voidReason ? `Motivo: ${sale.voidReason}` : 'Sin motivo indicado'}
            </AppText>
            {replacedBy ? (
              <Button
                label={`Ver venta #${replacedBy.number}`}
                variant="secondary"
                size="md"
                onPress={() => router.push(`/sale/${replacedBy.id}`)}
              />
            ) : null}
          </Card>
        ) : null}

        {replaces ? (
          <Card style={[styles.warning, { borderColor: colors.border }]}>
            <AppText variant="bodyStrong">{`Corrige la venta #${replaces.number}`}</AppText>
            <Button
              label={`Ver venta #${replaces.number}`}
              variant="secondary"
              size="md"
              onPress={() => router.push(`/sale/${replaces.id}`)}
            />
          </Card>
        ) : null}

        <Card style={styles.card}>
          <AppText variant="heading">Productos</AppText>
          {items.map((item, index) => (
            <View key={item.id}>
              {index > 0 ? <Divider /> : null}
              <View style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <AppText variant="bodyStrong">{item.productName}</AppText>
                  <AppText variant="caption" tone="secondary">
                    {`${item.presentationName} x${formatQuantity(item.quantityMilli)} · ${formatCurrency(item.unitPrice)} c/u`}
                  </AppText>
                </View>
                <AppText variant="bodyStrong">{formatCurrency(item.lineTotal)}</AppText>
              </View>
            </View>
          ))}
        </Card>

        <Card style={styles.card}>
          <DetailRow label="Total" value={formatCurrency(sale.total)} strong />
          {sale.paymentMethod === 'cash' && sale.cashReceived !== null ? (
            <>
              <DetailRow label="Pagó con" value={formatCurrency(sale.cashReceived)} />
              <DetailRow label="Vuelto" value={formatCurrency(sale.changeGiven ?? 0)} />
            </>
          ) : null}
          {!voided ? <DetailRow label="Ganancia" value={formatCurrency(profit)} /> : null}
        </Card>

        {sale.paymentMethod === 'transfer' ? (
          <Card style={styles.card}>
            <TransferEvidenceSection
              saleId={sale.id}
              initialUri={detail.evidenceUri}
              editable={canModify}
              onChanged={onChanged}
            />
          </Card>
        ) : null}

        {canModify ? (
          <View style={styles.actions}>
            <Button
              label="Corregir venta"
              variant="secondary"
              onPress={() => {
                void askCorrection();
              }}
            />
            <Button
              label="Anular venta"
              variant="danger"
              onPress={() => voidSheet.current?.present()}
            />
          </View>
        ) : null}

        {!voided && !shiftIsOpen ? (
          <AppText variant="caption" tone="muted">
            El turno de esta venta ya está cerrado: no se puede anular ni corregir.
          </AppText>
        ) : null}
      </ScrollView>

      <VoidSaleSheet
        sheetRef={voidSheet}
        saleId={sale.id}
        saleNumber={sale.number}
        onVoided={onChanged}
      />
    </>
  );
}

function DetailRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.rowBetween}>
      <AppText variant={strong ? 'heading' : 'body'} tone={strong ? 'default' : 'secondary'}>
        {label}
      </AppText>
      <AppText variant={strong ? 'price' : 'bodyStrong'}>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
  badges: { flexDirection: 'row', gap: spacing.sm },
  warning: { gap: spacing.sm, borderWidth: 1 },
  card: { gap: spacing.md },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  itemInfo: { flex: 1, gap: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { gap: spacing.md },
});