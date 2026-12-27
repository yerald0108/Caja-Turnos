import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { notifyDialog } from '@/components/dialog/dialog';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { digitsOnly, formatCardInput, formatPhoneInput } from '@/domain/transfer-details';
import {
  transferDetailsSchema,
  type TransferDetailsFormValues,
} from '@/features/settings/schemas/transfer-details.schema';
import { haptics } from '@/lib/haptics';
import { loadTransferDetails, saveTransferDetails } from '@/services/settings.service';
import { spacing } from '@/theme';

type Props = { refreshKey: number };

export function TransferDetailsFields({ refreshKey }: Props) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<TransferDetailsFormValues>({
    resolver: zodResolver(transferDetailsSchema),
    defaultValues: { card: '', phone: '' },
  });

  useEffect(() => {
    let cancelled = false;
    loadTransferDetails()
      .then((details) => {
        if (!cancelled) {
          reset({ card: formatCardInput(details.card), phone: details.phone });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshKey, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveTransferDetails({
        card: digitsOnly(values.card),
        phone: digitsOnly(values.phone),
      });
      reset(values);
      haptics.success();
      toast.success('Datos guardados');
    } catch {
      haptics.error();
      void notifyDialog({
        title: 'No se pudieron guardar los datos',
        message: 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.texts}>
        <AppText variant="label" tone="secondary">
          Datos para confirmar la transferencia
        </AppText>
        <AppText variant="caption" tone="muted">
          Se muestran junto al QR y se copian con un solo botón. Los dos son opcionales.
        </AppText>
      </View>

      <Controller
        control={control}
        name="card"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            label="Número de tarjeta"
            placeholder="0000 0000 0000 0000"
            value={value}
            onChangeText={(text) => onChange(formatCardInput(text))}
            onBlur={onBlur}
            error={error?.message}
            keyboardType="number-pad"
            maxLength={19}
            hint="16 dígitos"
          />
        )}
      />

      <Controller
        control={control}
        name="phone"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            label="Móvil a confirmar"
            placeholder="00000000"
            value={value}
            onChangeText={(text) => onChange(formatPhoneInput(text))}
            onBlur={onBlur}
            error={error?.message}
            keyboardType="number-pad"
            maxLength={8}
            hint="8 dígitos"
          />
        )}
      />

      <Button
        label="Guardar datos"
        variant="secondary"
        disabled={!isDirty}
        loading={isSubmitting}
        onPress={() => {
          void onSubmit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  texts: { gap: spacing.xs },
});