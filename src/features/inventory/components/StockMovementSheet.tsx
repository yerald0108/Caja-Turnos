import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, type RefObject } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import {
  INVENTORY_ACTIONS,
  INVENTORY_ACTION_LABELS,
  WASTE_REASONS,
  WASTE_REASON_LABELS,
} from '@/constants/stock-reasons';
import type { ProductWithPresentations } from '@/domain/models/product';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { parseQuantityInput } from '@/domain/quantity';
import { costPerBaseFromPurchase, toBaseQuantity } from '@/domain/units';
import {
  stockMovementSchema,
  toMovementInput,
  type StockMovementFormValues,
} from '@/features/inventory/schemas/stock-movement.schema';
import { BASE_UNIT_ID, unitOptionsFor } from '@/features/inventory/units';
import { useShift } from '@/features/shift/hooks/useShift';
import { formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { registerStockMovement } from '@/services/inventory.service';
import { spacing } from '@/theme';
import { toast } from '@/components/toast/toast';
import { notifyDialog } from '@/components/dialog/dialog';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  product: ProductWithPresentations | null;
  onSaved: () => void;
  onDismiss: () => void;
};

export function StockMovementSheet({ sheetRef, product, onSaved, onDismiss }: Props) {
  return (
    <AppSheet
      ref={sheetRef}
      title="Movimiento de inventario"
      snapPoints={['88%']}
      scrollable
      onDismiss={onDismiss}
    >
      {product ? (
        <MovementForm
          key={product.id}
          product={product}
          onSaved={() => {
            sheetRef.current?.dismiss();
            onSaved();
          }}
        />
      ) : null}
    </AppSheet>
  );
}

type FormProps = { product: ProductWithPresentations; onSaved: () => void };

function MovementForm({ product, onSaved }: FormProps) {
  const { shift } = useShift();
  const units = useMemo(() => unitOptionsFor(product), [product]);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<StockMovementFormValues>({
    resolver: zodResolver(stockMovementSchema),
    defaultValues: {
      action: 'in',
      unitId: BASE_UNIT_ID,
      quantity: '',
      totalCost: '',
      reason: 'broken',
      note: '',
    },
  });

  const action = useWatch({ control, name: 'action' });
  const unitId = useWatch({ control, name: 'unitId' });
  const quantityText = useWatch({ control, name: 'quantity' });
  const totalCostText = useWatch({ control, name: 'totalCost' });
  const reason = useWatch({ control, name: 'reason' });

  const unit = units.find((option) => option.id === unitId) ?? units[0];
  const quantityMilli = parseQuantityInput(quantityText) ?? 0;
  const baseMilli = unit ? toBaseQuantity(unit.baseQuantityMilli, quantityMilli) : 0;

  const isOut = action !== 'in';
  const overStock = isOut && baseMilli > product.stockMilli;
  const resulting = product.stockMilli + (isOut ? -baseMilli : baseMilli);
  const noShift = action === 'waste' && shift === null;

  const totalCost = isMoneyInput(totalCostText) ? parseMoneyInput(totalCostText) : null;
  const newCostMilli =
    action === 'in' && totalCost !== null && totalCost > 0 && baseMilli > 0
      ? costPerBaseFromPurchase(totalCost, baseMilli)
      : null;

  const submitLabel =
    action === 'in' ? 'Registrar entrada' : action === 'out' ? 'Registrar salida' : 'Registrar merma';

  const onSubmit = handleSubmit(async (values) => {
    const selected = units.find((option) => option.id === values.unitId) ?? units[0];
    if (!selected) {
      return;
    }
    const base = toBaseQuantity(
      selected.baseQuantityMilli,
      parseQuantityInput(values.quantity) ?? 0,
    );

    try {
      await registerStockMovement(toMovementInput(values, product.id, base));
      haptics.success();
      toast.success(
        `${INVENTORY_ACTION_LABELS[values.action]} registrada`,
        `${product.name}: ${formatQuantity(base)} ${product.baseUnit}`,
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
    <View style={styles.fill}>
      <BottomSheetScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.group}>
          <AppText variant="heading">{product.name}</AppText>
          <AppText tone="secondary">
            {`Stock actual: ${formatQuantity(product.stockMilli)} ${product.baseUnit}`}
          </AppText>
        </View>

        <View style={styles.wrap}>
          {INVENTORY_ACTIONS.map((item) => (
            <Chip
              key={item}
              label={INVENTORY_ACTION_LABELS[item]}
              selected={action === item}
              onPress={() => setValue('action', item)}
            />
          ))}
        </View>

        {action === 'waste' ? (
          <View style={styles.group}>
            <AppText variant="label" tone="secondary">
              Motivo
            </AppText>
            <View style={styles.wrap}>
              {WASTE_REASONS.map((item) => (
                <Chip
                  key={item}
                  label={WASTE_REASON_LABELS[item]}
                  selected={reason === item}
                  onPress={() => setValue('reason', item)}
                />
              ))}
            </View>
            {noShift ? (
              <Badge tone="warning" label="Abre un turno para registrar mermas" />
            ) : null}
          </View>
        ) : null}

        {units.length > 1 ? (
          <View style={styles.group}>
            <AppText variant="label" tone="secondary">
              Unidad
            </AppText>
            <View style={styles.wrap}>
              {units.map((option) => (
                <Chip
                  key={option.id}
                  label={option.label}
                  selected={unitId === option.id}
                  onPress={() => setValue('unitId', option.id)}
                />
              ))}
            </View>
          </View>
        ) : null}

        <Controller
          control={control}
          name="quantity"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <TextField
              inSheet
              label={`Cantidad (${unit?.label ?? product.baseUnit})`}
              placeholder="0"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              keyboardType="decimal-pad"
            />
          )}
        />

        {baseMilli > 0 ? (
          <View style={styles.group}>
            {unit && unit.id !== BASE_UNIT_ID ? (
              <AppText variant="caption" tone="muted">
                {`Equivale a ${formatQuantity(baseMilli)} ${product.baseUnit}`}
              </AppText>
            ) : null}
            {overStock ? (
              <Badge
                tone="danger"
                label={`Solo hay ${formatQuantity(product.stockMilli)} ${product.baseUnit}`}
              />
            ) : (
              <AppText variant="caption" tone="muted">
                {`Quedará en ${formatQuantity(resulting)} ${product.baseUnit}`}
              </AppText>
            )}
          </View>
        ) : null}

        {action === 'in' ? (
          <Controller
            control={control}
            name="totalCost"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                inSheet
                label="Total pagado (opcional)"
                placeholder="0"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                keyboardType="number-pad"
                suffix="CUP"
                hint={
                  newCostMilli !== null
                    ? `Nuevo costo: ${formatQuantity(newCostMilli)} CUP por unidad base (${product.baseUnit})`
                    : 'Si lo escribes, el costo del producto se actualiza con esta compra'
                }
              />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="note"
          render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
            <TextField
              inSheet
              label="Nota (opcional)"
              placeholder="Ej. Compra del mercado"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="sentences"
            />
          )}
        />
      </BottomSheetScrollView>

      <Button
        label={submitLabel}
        disabled={overStock || noShift}
        loading={isSubmitting}
        onPress={() => {
          void onSubmit();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.lg, paddingBottom: spacing.lg },
  group: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});