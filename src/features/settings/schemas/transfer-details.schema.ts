import { z } from 'zod';
import { isValidCard, isValidPhone } from '@/domain/transfer-details';

export const transferDetailsSchema = z.object({
  card: z.string().refine(isValidCard, 'La tarjeta debe tener exactamente 16 dígitos'),
  phone: z.string().refine(isValidPhone, 'El móvil debe tener exactamente 8 dígitos'),
});

export type TransferDetailsFormValues = z.infer<typeof transferDetailsSchema>;