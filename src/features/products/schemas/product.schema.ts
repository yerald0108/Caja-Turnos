import { z } from 'zod';
import type { ProductDraft, ProductWithPresentations } from '@/domain/models/product';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { parseQuantityInput, quantityToInput } from '@/domain/quantity';

const optionalQuantity = z
  .string()
  .refine((value) => value.trim() === '' || parseQuantityInput(value) !== null, 'Cantidad no válida');

const presentationFormSchema = z.object({
  /** Vacío si la presentación es nueva. */
  presentationId: z.string(),
  name: z.string().trim().min(1, 'Escribe el nombre').max(30, 'Máximo 30 caracteres'),
  baseQuantity: z
    .string()
    .refine((value) => (parseQuantityInput(value) ?? 0) > 0, 'Escribe una cantidad mayor que cero'),
  price: z.string().refine(isMoneyInput, 'Escribe el precio, sin decimales'),
});

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Escribe el nombre del producto').max(60, 'Máximo 60 caracteres'),
    category: z.string().trim().max(30, 'Máximo 30 caracteres'),
    /** Foto como "data URI". Vacío significa que el producto no tiene foto. */
    photoUri: z.string(),
    baseUnit: z.string().trim().min(1, 'Indica la unidad base').max(20, 'Máximo 20 caracteres'),
    cost: z
      .string()
      .refine((value) => parseQuantityInput(value) !== null, 'Escribe el costo (usa 0 si no aplica)'),
    minStock: optionalQuantity,
    initialStock: optionalQuantity,
    presentations: z.array(presentationFormSchema).min(1, 'Agrega al menos una presentación'),
  })
  .refine(
    (values) => {
      const names = values.presentations.map((presentation) => presentation.name.trim().toLowerCase());
      return new Set(names).size === names.length;
    },
    { message: 'Hay presentaciones con el mismo nombre', path: ['presentations'] },
  );

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type PresentationFormValues = ProductFormValues['presentations'][number];

export function emptyPresentation(): PresentationFormValues {
  return { presentationId: '', name: '', baseQuantity: '1', price: '' };
}

export function emptyFormValues(): ProductFormValues {
  return {
    name: '',
    category: '',
    photoUri: '',
    baseUnit: '',
    cost: '',
    minStock: '',
    initialStock: '',
    presentations: [emptyPresentation()],
  };
}

export function toFormValues(product: ProductWithPresentations): ProductFormValues {
  return {
    name: product.name,
    category: product.category ?? '',
    photoUri: product.photoUri ?? '',
    baseUnit: product.baseUnit,
    cost: quantityToInput(product.costPerBaseMilli),
    minStock: product.minStockMilli > 0 ? quantityToInput(product.minStockMilli) : '',
    initialStock: '',
    presentations: product.presentations.map((presentation) => ({
      presentationId: presentation.id,
      name: presentation.name,
      baseQuantity: quantityToInput(presentation.baseQuantityMilli),
      price: String(presentation.price),
    })),
  };
}

export function toProductDraft(values: ProductFormValues): ProductDraft {
  const category = values.category.trim();
  return {
    name: values.name.trim(),
    category: category === '' ? null : category,
    photoUri: values.photoUri === '' ? null : values.photoUri,
    baseUnit: values.baseUnit.trim(),
    costPerBaseMilli: parseQuantityInput(values.cost) ?? 0,
    minStockMilli: values.minStock.trim() === '' ? 0 : (parseQuantityInput(values.minStock) ?? 0),
    initialStockMilli:
      values.initialStock.trim() === '' ? 0 : (parseQuantityInput(values.initialStock) ?? 0),
    presentations: values.presentations.map((presentation) => ({
      id: presentation.presentationId === '' ? null : presentation.presentationId,
      name: presentation.name.trim(),
      baseQuantityMilli: parseQuantityInput(presentation.baseQuantity) ?? 0,
      price: parseMoneyInput(presentation.price) ?? 0,
    })),
  };
}