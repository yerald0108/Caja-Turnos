import { z } from 'zod';
import {
  CASH_MOVEMENT_CATEGORIES,
  CASH_MOVEMENT_DIRECTIONS,
} from '@/domain/models/cash-movement';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { CATEGORIES_BY_DIRECTION } from '@/features/shift/constants';
import type { NewCashMovementInput } from '@/services/shift.service';

export const cashMovementSchema = z
  .object({
    direction: z.enum(CASH_MOVEMENT_DIRECTIONS),
    category: z.enum(CASH_MOVEMENT_CATEGORIES),
    amount: z
      .string()
      .refine(
        (value) => isMoneyInput(value) && (parseMoneyInput(value) ?? 0) > 0,
        'Escribe un monto mayor que cero',
      ),
    note: z.string().trim().max(120, 'Máximo 120 caracteres'),
  })
  .refine((values) => CATEGORIES_BY_DIRECTION[values.direction].includes(values.category), {
    message: 'Categoría no válida',
    path: ['category'],
  });

export type CashMovementFormValues = z.infer<typeof cashMovementSchema>;

export function toCashMovementInput(values: CashMovementFormValues): NewCashMovementInput {
  const note = values.note.trim();
  return {
    direction: values.direction,
    category: values.category,
    amount: parseMoneyInput(values.amount) ?? 0,
    note: note === '' ? null : note,
  };
}