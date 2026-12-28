import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { notifyDialog } from '@/components/dialog/dialog';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { hasErrorCode } from '@/domain/errors';
import type { ProductCountLine } from '@/domain/models/product-count';
import type { Shift } from '@/domain/models/shift';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { ProductCountFlow } from '@/features/product-count/components/ProductCountFlow';
import {
  openShiftSchema,
  type OpenShiftFormValues,
} from '@/features/shift/schemas/open-shift.schema';
import { useShiftStore } from '@/features/shift/store/shift.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { loadOpeningContext, openShift } from '@/services/shift.service';
import { spacing } from '@/theme';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
};

export function OpenShiftSheet({ sheetRef }: Props) {
  const openedShift = useRef<Shift | null>(null);

  return (
    <AppSheet
      ref={sheetRef}
      title="Abrir turno"
      onDismiss={() => {
        // El turno se publica al terminar de cerrar la hoja, para que la pantalla no cambie con la hoja a medias.
        if (openedShift.current) {
          useShiftStore.getState().setShift(openedShift.current);
          openedShift.current = null;
        }
      }}
    >
      <OpenShiftForm
        onOpened={(shift) => {
          openedShift.current = shift;
          sheetRef.current?.dismiss();
        }}
      />
    </AppSheet>
  );
}

function comparisonLabel(typed: number, previous: number): string {
  const difference = typed - previous;
  if (difference === 0) {
    return 'Igual que la caja inicial anterior';
  }
  const amount = formatCurrency(Math.abs(difference));
  return difference > 0
    ? `${amount} más que la caja inicial anterior`
    : `${amount} menos que la caja inicial anterior`;
}

function OpenShiftForm({ onOpened }: { onOpened: (shift: Shift) => void }) {
  const [previousOpening, setPreviousOpening] = useState<number | null>(null);
  const [productCount, setProductCount] = useState<readonly ProductCountLine[] | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<OpenShiftFormValues>({
    resolver: zodResolver(openShiftSchema),
    defaultValues: { openingCash: '' },
  });

  const typed = useWatch({ control, name: 'openingCash' });
  const typedAmount = isMoneyInput(typed) ? parseMoneyInput(typed) : null;

  useEffect(() => {
    let cancelled = false;
    loadOpeningContext()
      .then((context) => {
        if (!cancelled) {
          setPreviousOpening(context.previousOpeningCash);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const shift = await openShift(parseMoneyInput(values.openingCash) ?? 0, productCount);
      haptics.success();
      toast.success('Turno abierto', `Caja inicial ${formatCurrency(shift.openingCash)}`);
      onOpened(shift);
    } catch (error: unknown) {
      if (hasErrorCode(error, 'SHIFT_ALREADY_OPEN')) {
        await useShiftStore.getState().load();
        void notifyDialog({
          title: 'Ya hay un turno abierto',
          message: 'Se actualizó la pantalla con el turno actual.',
          tone: 'warning',
        });
        return;
      }
      haptics.error();
      void notifyDialog({
        title: 'No se pudo abrir el turno',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="openingCash"
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            inSheet
            label="Dinero en caja"
            placeholder="0"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={error?.message}
            keyboardType="number-pad"
            suffix="CUP"
            hint="El efectivo con el que empiezas el turno"
          />
        )}
      />

      {previousOpening !== null && typedAmount !== previousOpening ? (
        <Button
          label={`Usar la caja inicial anterior · ${formatCurrency(previousOpening)}`}
          variant="secondary"
          size="md"
          onPress={() =>
            setValue('openingCash', String(previousOpening), {
              shouldDirty: true,
              shouldValidate: true,
            })
          }
        />
      ) : null}

      {previousOpening !== null && typedAmount !== null ? (
        <Badge label={comparisonLabel(typedAmount, previousOpening)} />
      ) : null}

      <ProductCountFlow
        kind="opening"
        shiftId={null}
        value={productCount}
        onChange={setProductCount}
      />

      <Button
        label="Abrir turno"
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
});