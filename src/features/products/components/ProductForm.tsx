import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import { hasErrorCode } from '@/domain/errors';
import { UNIT_SUGGESTIONS } from '@/features/products/constants';
import {
  emptyPresentation,
  productFormSchema,
  toProductDraft,
  type ProductFormValues,
} from '@/features/products/schemas/product.schema';
import { formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { archiveProduct, createProduct, updateProduct } from '@/services/product.service';
import { spacing, useTheme } from '@/theme';
import { PresentationEditor } from './PresentationEditor';
import { toast } from '@/components/toast/toast';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { ProductPhotoField } from './ProductPhotoField';

type Props = {
  /** Id del producto al editar; null al crear. */
  productId: string | null;
  initialValues: ProductFormValues;
  categories: string[];
  stockMilli: number | null;
  baseUnit: string | null;
};

export function ProductForm({ productId, initialValues, categories, stockMilli, baseUnit }: Props) {
  const router = useRouter();
  const { colors } = useTheme();
  const isEditing = productId !== null;

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: initialValues,
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'presentations' });
  const unitValue = useWatch({ control, name: 'baseUnit' });
  const categoryValue = useWatch({ control, name: 'category' });
  const photoValue = useWatch({ control, name: 'photoUri' });
  const nameValue = useWatch({ control, name: 'name' });

  const listError = errors.presentations?.root?.message ?? errors.presentations?.message;

  const onSubmit = handleSubmit(async (values) => {
    const draft = toProductDraft(values);
    try {
      if (productId) {
        await updateProduct(productId, draft);
      } else {
        await createProduct(draft);
      }
      haptics.success();
      toast.success(productId ? 'Cambios guardados' : 'Producto creado', draft.name);
      router.back();
    } catch (error: unknown) {
      if (hasErrorCode(error, 'DUPLICATE_PRODUCT_NAME')) {
        haptics.warning();
        setError('name', { message: 'Ya existe un producto con este nombre' });
        return;
      }
      haptics.error();
      void notifyDialog({
        title: 'No se pudo guardar',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  });

  const confirmDelete = async () => {
    if (!productId) {
      return;
    }
    const confirmed = await confirmDialog({
      title: 'Eliminar producto',
      message:
        'Dejará de aparecer en Vender e Inventario. Las ventas y los reportes anteriores se conservan.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await archiveProduct(productId);
      haptics.success();
      toast.info('Producto eliminado');
      router.back();
    } catch {
      void notifyDialog({ title: 'No se pudo eliminar', message: 'Intenta de nuevo.', tone: 'danger' });
    }
  };

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={isEditing ? 'Editar producto' : 'Nuevo producto'}
          onBack={() => router.back()}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ProductPhotoField
          value={photoValue}
          name={nameValue}
          onChange={(uri) => setValue('photoUri', uri, { shouldDirty: true })}
        />
        <View style={styles.section}>
          <Controller
            control={control}
            name="name"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label="Nombre"
                placeholder="Ej. Aceite"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                autoCapitalize="words"
              />
            )}
          />

          <Controller
            control={control}
            name="category"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label="Categoría (opcional)"
                placeholder="Ej. Aceites, Cigarros"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                autoCapitalize="sentences"
              />
            )}
          />

          {categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chips}
            >
              {categories.map((category) => (
                <Chip
                  key={category}
                  label={category}
                  selected={categoryValue.trim().toLowerCase() === category.toLowerCase()}
                  onPress={() => setValue('category', category, { shouldDirty: true })}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>

        <View style={styles.section}>
          <AppText variant="heading">Unidad y costo</AppText>

          <Controller
            control={control}
            name="baseUnit"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label="Unidad base (en plural)"
                placeholder="Ej. onzas, unidades"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                editable={!isEditing}
                hint={
                  isEditing
                    ? 'No se puede cambiar después de crear el producto'
                    : 'La unidad más pequeña que vendes. El inventario se controla en esta unidad'
                }
                autoCapitalize="none"
              />
            )}
          />

          {!isEditing ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chips}
            >
              {UNIT_SUGGESTIONS.map((unit) => (
                <Chip
                  key={unit}
                  label={unit}
                  selected={unitValue.trim().toLowerCase() === unit}
                  onPress={() =>
                    setValue('baseUnit', unit, { shouldDirty: true, shouldValidate: true })
                  }
                />
              ))}
            </ScrollView>
          ) : null}

          <Controller
            control={control}
            name="minStock"
            render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
              <TextField
                label="Stock mínimo (opcional)"
                placeholder="0"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                keyboardType="decimal-pad"
                suffix={unitValue.trim() === '' ? undefined : unitValue.trim()}
                hint="Te avisamos en Inventario cuando el stock llegue a esta cantidad"
              />
            )}
          />

          {isEditing ? (
            <Card style={styles.stockCard}>
              <AppText variant="label" tone="secondary">
                Stock actual
              </AppText>
              <AppText variant="heading">
                {`${formatQuantity(stockMilli ?? 0)} ${baseUnit ?? ''}`}
              </AppText>
              <AppText variant="caption" tone="muted">
                Se ajusta con entradas y salidas de inventario.
              </AppText>
            </Card>
          ) : (
            <Controller
              control={control}
              name="initialStock"
              render={({ field: { value, onChange, onBlur }, fieldState: { error } }) => (
                <TextField
                  label="Stock inicial (opcional)"
                  placeholder="0"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                  keyboardType="decimal-pad"
                  suffix={unitValue.trim() === '' ? undefined : unitValue.trim()}
                  hint="Puedes dejarlo vacío y registrar la entrada después"
                />
              )}
            />
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="heading">Presentaciones</AppText>
            <AppText tone="secondary">
              Cada forma de vender tiene su propio precio. Ejemplo: onza, libra, botella.
            </AppText>
          </View>

          {fields.map((field, index) => (
            <PresentationEditor
              key={field.id}
              control={control}
              index={index}
              unitLabel={unitValue}
              canRemove={fields.length > 1}
              onRemove={() => remove(index)}
            />
          ))}

          {listError ? (
            <AppText variant="caption" tone="danger">
              {listError}
            </AppText>
          ) : null}

          <Button
            label="Agregar presentación"
            icon={Plus}
            variant="secondary"
            size="md"
            onPress={() => append(emptyPresentation())}
          />
        </View>

        {isEditing ? (
          <Button
            label="Eliminar producto"
            variant="danger"
            onPress={() => {
              void confirmDelete();
            }}
          />
        ) : null}
      </ScrollView>

      <View
        style={[
          styles.footer,
          { backgroundColor: colors.background, borderTopColor: colors.border },
        ]}
      >
        <Button
          label={isEditing ? 'Guardar cambios' : 'Crear producto'}
          loading={isSubmitting}
          onPress={() => {
            void onSubmit();
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrap: { paddingHorizontal: spacing.xl },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.xxl,
  },
  section: { gap: spacing.lg },
  sectionHeader: { gap: spacing.xs },
  chips: { gap: spacing.sm },
  stockCard: { gap: spacing.xs },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});