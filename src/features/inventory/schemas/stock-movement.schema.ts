import { z } from 'zod';
import { INVENTORY_ACTIONS, WASTE_REASONS } from '@/constants/stock-reasons';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { parseQuantityInput } from '@/domain/quantity';
import type { RegisterMovementInput } from '@/services/inventory.service';

export const stockMovementSchema = z.object({
  action: z.enum(INVENTORY_ACTIONS),
  /** "base" o el id de una presentación. */
  unitId: z.string().min(1),
  quantity: z
    .string()
    .refine((value) => (parseQuantityInput(value) ?? 0) > 0, 'Escribe una cantidad mayor que cero'),
  /** Total pagado. Solo se usa en las entradas. Vacío significa que no hay compra. */
  totalCost: z
    .string()
    .refine(
      (value) => value.trim() === '' || (isMoneyInput(value) && (parseMoneyInput(value) ?? 0) > 0),
      'Escribe un monto mayor que cero, sin decimales',
    ),
  reason: z.enum(WASTE_REASONS),
  note: z.string().trim().max(120, 'Máximo 120 caracteres'),
});

export type StockMovementFormValues = z.infer<typeof stockMovementSchema>;

export function toMovementInput(
  values: StockMovementFormValues,
  productId: string,
  baseQuantityMilli: number,
): RegisterMovementInput {
  const note = values.note.trim();
  const totalCost =
    values.action === 'in' && isMoneyInput(values.totalCost)
      ? parseMoneyInput(values.totalCost)
      : null;

  return {
    productId,
    action: values.action,
    baseQuantityMilli,
    totalCost,
    reason: values.action === 'waste' ? values.reason : null,
    note: note === '' ? null : note,
  };
}