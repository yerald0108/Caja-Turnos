import { Trash2 } from 'lucide-react-native';
import { Controller, useWatch, type Control } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { TextField } from '@/components/ui/TextField';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { presentationCostMilli, presentationProfitMilli } from '@/domain/pricing';
import { marginPercent } from '@/domain/profit';
import { parseQuantityInput } from '@/domain/quantity';
import type { ProductFormValues } from '@/features/products/schemas/product.schema';
import { formatPercent, formatQuantity } from '@/lib/format';
import { spacing } from '@/theme';

type Props = {
  control: Control<ProductFormValues>;
  index: number;
  unitLabel: string;
  canRemove: boolean;
  onRemove: () => void;
};

export function PresentationEditor({ control, index, unitLabel, canRemove, onRemove }: Props) {
  const quantityLabel = unitLabel.trim() === '' ? 'unidad base' : unitLabel.trim();

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">{`Presentación ${index + 1}`}</AppText>
        {canRemove ? (
          <IconButton
            icon={Trash2}
            onPress={onRemove}
            accessibilityLabel={`Quitar presentación ${index + 1}`}
            size={40}
          />
        ) : null}
      </View>

      <Controller
        control={control}
        name={`presentations.${index}.name`}
        render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
          <TextField
            label="Nombre"
            placeholder="Ej. Libra, Onza, Suelto, Cajetilla"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={error?.message}
            autoCapitalize="words"
          />
        )}
      />

      <View style={styles.row}>
        <View style={styles.flex}>
          <Controller
            control={control}
            name={`presentations.${index}.baseQuantity`}
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label={`Contiene (${quantityLabel})`}
                placeholder="1"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                keyboardType="decimal-pad"
              />
            )}
          />
        </View>
        <View style={styles.flex}>
          <Controller
            control={control}
            name={`presentations.${index}.price`}
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label="Precio de venta"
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
        </View>
      </View>

      <Estimate control={control} index={index} />
    </Card>
  );
}

function Estimate({ control, index }: { control: Control<ProductFormValues>; index: number }) {
  const cost = useWatch({ control, name: 'cost' });
  const quantity = useWatch({ control, name: `presentations.${index}.baseQuantity` });
  const price = useWatch({ control, name: `presentations.${index}.price` });

  const costPerBaseMilli = parseQuantityInput(cost ?? '');
  const baseQuantityMilli = parseQuantityInput(quantity ?? '');

  if (
    costPerBaseMilli === null ||
    baseQuantityMilli === null ||
    baseQuantityMilli <= 0 ||
    !isMoneyInput(price ?? '')
  ) {
    return null;
  }

  const priceValue = parseMoneyInput(price ?? '') ?? 0;
  const costMilli = presentationCostMilli(baseQuantityMilli, costPerBaseMilli);
  const profitMilli = presentationProfitMilli(priceValue, baseQuantityMilli, costPerBaseMilli);
  const margin = marginPercent(profitMilli, priceValue * 1000);

  return (
    <View style={styles.estimate}>
      {profitMilli < 0 ? (
        <Badge
          tone="danger"
          label={`Por debajo del costo: pierdes ${formatQuantity(-profitMilli)} CUP`}
        />
      ) : (
        <Badge
          tone="success"
          label={`Ganancia ${formatQuantity(profitMilli)} CUP · ${formatPercent(margin)}`}
        />
      )}
      <AppText variant="caption" tone="secondary">
        {`Costo de esta presentación: ${formatQuantity(costMilli)} CUP`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  estimate: { gap: spacing.sm },
});