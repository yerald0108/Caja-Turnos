import { zodResolver } from '@hookform/resolvers/zod';
import type { RefObject } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import {
  CASH_MOVEMENT_CATEGORY_LABELS,
  type CashMovementDirection,
} from '@/domain/models/cash-movement';
import {
  CATEGORIES_BY_DIRECTION,
  DEFAULT_CATEGORY,
  DIRECTION_LABELS,
} from '@/features/shift/constants';
import {
  cashMovementSchema,
  toCashMovementInput,
  type CashMovementFormValues,
} from '@/features/shift/schemas/cash-movement.schema';
import { haptics } from '@/lib/haptics';
import { addCashMovement } from '@/services/shift.service';
import { spacing } from '@/theme';
import { toast } from '@/components/toast/toast';
import { formatCurrency } from '@/lib/format';
import { notifyDialog } from '@/components/dialog/dialog';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  shiftId: string;
  onSaved: () => void;
};

const DIRECTIONS: readonly CashMovementDirection[] = ['out', 'in'];

export function CashMovementSheet({ sheetRef, shiftId, onSaved }: Props) {
  return (
    <AppSheet ref={sheetRef} title="Movimiento de caja">
      <CashMovementForm
        shiftId={shiftId}
        onSaved={() => {
          onSaved();
          sheetRef.current?.dismiss();
        }}
      />
    </AppSheet>
  );
}

function CashMovementForm({ shiftId, onSaved }: { shiftId: string; onSaved: () => void }) {
  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<CashMovementFormValues>({
    resolver: zodResolver(cashMovementSchema),
    defaultValues: { direction: 'out', category: DEFAULT_CATEGORY.out, amount: '', note: '' },
  });

  const direction = useWatch({ control, name: 'direction' });
  const category = useWatch({ control, name: 'category' });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const input = toCashMovementInput(values);
      await addCashMovement(shiftId, input);
      haptics.success();
      toast.success(
        input.direction === 'out' ? 'Salida de caja registrada' : 'Entrada de caja registrada',
        formatCurrency(input.amount),
      );
      onSaved();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo registrar',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  });

  return (
    <View style={styles.form}>
      <View style={styles.wrap}>
        {DIRECTIONS.map((item) => (
          <Chip
            key={item}
            label={DIRECTION_LABELS[item]}
            selected={direction === item}
            onPress={() => {
              setValue('direction', item);
              setValue('category', DEFAULT_CATEGORY[item]);
            }}
          />
        ))}
      </View>

      <View style={styles.group}>
        <AppText variant="label" tone="secondary">
          Motivo
        </AppText>
        <View style={styles.wrap}>
          {CATEGORIES_BY_DIRECTION[direction].map((item) => (
            <Chip
              key={item}
              label={CASH_MOVEMENT_CATEGORY_LABELS[item]}
              selected={category === item}
              onPress={() => setValue('category', item)}
            />
          ))}
        </View>
      </View>

      <Controller
        control={control}
        name="amount"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            inSheet
            label="Monto"
            placeholder="0"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={error?.message}
            keyboardType="number-pad"
            suffix="CUP"
          />
        )}
      />

      <Controller
        control={control}
        name="note"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            inSheet
            label="Nota (opcional)"
            placeholder="Ej. Pago del aceite"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={error?.message}
            autoCapitalize="sentences"
          />
        )}
      />

      <Button
        label={direction === 'out' ? 'Registrar salida' : 'Registrar entrada'}
        loading={isSubmitting}
        onPress={() => {
          void onSubmit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  group: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});