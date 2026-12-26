import { z } from 'zod';
import { isMoneyInput } from '@/domain/money';

export const openShiftSchema = z.object({
  openingCash: z
    .string()
    .refine(isMoneyInput, 'Escribe el dinero en caja (usa 0 si está vacía)'),
});

export type OpenShiftFormValues = z.infer<typeof openShiftSchema>;