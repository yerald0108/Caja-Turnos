import { Minus, Plus } from 'lucide-react-native';
import { useState, type RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { TextField } from '@/components/ui/TextField';
import type { ProductWithPresentations } from '@/domain/models/product';
import { lineTotal } from '@/domain/pricing';
import { parseQuantityInput, quantityToInput } from '@/domain/quantity';
import { toBaseQuantity } from '@/domain/units';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { radius, spacing, useTheme } from '@/theme';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { ProductPhoto } from '@/features/products/components/ProductPhoto';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  item: ProductWithPresentations | null;
  /** Unidades base de este producto que ya están en la venta, en milésimas. */
  inCartBaseMilli: number;
  onAdd: (presentationId: string, quantityMilli: number) => void;
  onDismiss: () => void;
};

export function PresentationPickerSheet({ sheetRef, item, inCartBaseMilli, onAdd, onDismiss }: Props) {
  return (
    <AppSheet ref={sheetRef} title={item?.name} onDismiss={onDismiss}>
      {item ? (
        <PickerContent
          key={item.id}
          item={item}
          inCartBaseMilli={inCartBaseMilli}
          onAdd={(presentationId, quantityMilli) => {
            onAdd(presentationId, quantityMilli);
            sheetRef.current?.dismiss();
          }}
        />
      ) : null}
    </AppSheet>
  );
}

type ContentProps = {
  item: ProductWithPresentations;
  inCartBaseMilli: number;
  onAdd: (presentationId: string, quantityMilli: number) => void;
};

function PickerContent({ item, inCartBaseMilli, onAdd }: ContentProps) {
  const [presentationId, setPresentationId] = useState(item.presentations[0]?.id ?? '');
  const [quantityText, setQuantityText] = useState('1');
  const { colors } = useTheme();
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);

  const presentation = item.presentations.find((candidate) => candidate.id === presentationId);
  if (!presentation) {
    return <AppText tone="secondary">Este producto no tiene presentaciones para vender.</AppText>;
  }

  const parsed = parseQuantityInput(quantityText);
  const quantityMilli = parsed ?? 0;
  const needBase = toBaseQuantity(presentation.baseQuantityMilli, quantityMilli);
  const available = item.stockMilli - inCartBaseMilli;
  const fits = needBase <= available;
  const canAdd = quantityMilli > 0 && (fits || stockPolicy === 'warn');
  const total = lineTotal(presentation.price, quantityMilli);
  const unit = item.baseUnit;

  return (
    <View style={styles.content}>
      <View style={styles.top}>
        <ProductPhoto
          uri={item.photoUri}
          name={item.name}
          letterVariant="heading"
          style={styles.photo}
        />
        <AppText tone="secondary" style={styles.flex}>
          {available > 0
            ? `${formatQuantity(available)} ${unit} disponibles`
            : inCartBaseMilli > 0
              ? 'Todo el stock ya está en la venta actual'
              : 'Sin stock disponible'}
        </AppText>
      </View>

      <View style={styles.group}>
        <AppText variant="heading">Presentación</AppText>
        <View style={styles.wrap}>
          {item.presentations.map((option) => {
            const selected = option.id === presentationId;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.tap();
                  setPresentationId(option.id);
                }}
                style={[
                  styles.option,
                  selected
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <AppText variant="bodyStrong" tone={selected ? 'inverse' : 'default'}>
                  {option.name}
                </AppText>
                <AppText variant="caption" tone={selected ? 'inverse' : 'secondary'}>
                  {formatCurrency(option.price)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="heading">Cantidad</AppText>
        <View style={styles.quantityRow}>
          <IconButton
            icon={Minus}
            accessibilityLabel="Disminuir cantidad"
            disabled={quantityMilli <= 1000}
            onPress={() => setQuantityText(quantityToInput(quantityMilli - 1000))}
          />
          <View style={styles.flex}>
            <TextField
              inSheet
              value={quantityText}
              onChangeText={setQuantityText}
              keyboardType="decimal-pad"
              selectTextOnFocus
              error={quantityText.trim() !== '' && parsed === null ? 'Cantidad no válida' : undefined}
            />
          </View>
          <IconButton
            icon={Plus}
            accessibilityLabel="Aumentar cantidad"
            onPress={() => setQuantityText(quantityToInput(quantityMilli + 1000))}
          />
        </View>

        {quantityMilli > 0 ? (
          <AppText variant="caption" tone="muted">
            {`Equivale a ${formatQuantity(needBase)} ${unit}`}
          </AppText>
        ) : null}

        {quantityMilli > 0 && !fits ? (
          <Badge
            tone={stockPolicy === 'warn' ? 'warning' : 'danger'}
            label={`${
              available > 0
                ? `Solo hay ${formatQuantity(available)} ${unit} disponibles`
                : 'No hay stock disponible'
            }${stockPolicy === 'warn' ? '. El stock quedará en negativo' : ''}`}
          />
        ) : null}
      </View>

      <Button
        label={`Agregar · ${formatCurrency(total)}`}
        disabled={!canAdd}
        onPress={() => onAdd(presentation.id, quantityMilli)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl },
  group: { gap: spacing.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flex: 1 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  option: {
    minWidth: 110,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  optionIdle: { borderWidth: 1 },
  optionSelected: { borderWidth: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  photo: { width: 72, height: 72, borderRadius: radius.lg },
});