import { useState, type RefObject } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import { haptics } from '@/lib/haptics';
import { voidSale } from '@/services/sale.service';
import { spacing } from '@/theme';
import { toast } from '@/components/toast/toast';
import { notifyDialog } from '@/components/dialog/dialog';

const QUICK_REASONS = ['Error al cobrar', 'El cliente se arrepintió', 'Producto devuelto'] as const;

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  saleId: string;
  saleNumber: number;
  onVoided: () => void;
};

export function VoidSaleSheet({ sheetRef, saleId, saleNumber, onVoided }: Props) {
  return (
    <AppSheet ref={sheetRef} title={`Anular venta #${saleNumber}`}>
      <VoidSaleForm
        saleId={saleId}
        onVoided={() => {
          sheetRef.current?.dismiss();
          toast.success(`Venta #${saleNumber} anulada`, 'El inventario volvió a su lugar');
          onVoided();
        }}
      />
    </AppSheet>
  );
}

function VoidSaleForm({ saleId, onVoided }: { saleId: string; onVoided: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await voidSale(saleId, reason);
      haptics.success();
      onVoided();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo anular',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.form}>
      <AppText tone="secondary">
        La venta quedará registrada como anulada, el inventario volverá a su lugar y el dinero
        saldrá del efectivo esperado.
      </AppText>

      <View style={styles.wrap}>
        {QUICK_REASONS.map((item) => (
          <Chip key={item} label={item} selected={reason === item} onPress={() => setReason(item)} />
        ))}
      </View>

      <TextField
        inSheet
        label="Motivo (opcional)"
        placeholder="Escribe el motivo"
        value={reason}
        onChangeText={setReason}
        maxLength={120}
        autoCapitalize="sentences"
      />

      <Button
        label="Anular venta"
        variant="danger"
        loading={saving}
        onPress={() => {
          void submit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});