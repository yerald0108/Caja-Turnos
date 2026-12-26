import { z } from 'zod';
import { PAYMENT_METHODS } from '../../constants/payment-methods';

/** Una línea de la venta en curso: qué presentación y cuánta cantidad (en milésimas). */
export const draftLineSchema = z.object({
  presentationId: z.string().min(1),
  quantityMilli: z.number().int().positive(),
});

export type DraftLine = z.infer<typeof draftLineSchema>;

/** Datos de una venta que corrige a otra ya cobrada. */
export const correctionSchema = z.object({
  saleId: z.string().min(1),
  /** Número visible de la venta original: Venta #12. */
  number: z.number().int().positive(),
  /** Unidades base que la venta original ya tenía descontadas, por producto (milésimas). */
  creditByProduct: z.record(z.string(), z.number().int().nonnegative()),
});

export type Correction = z.infer<typeof correctionSchema>;

export const heldSalePayloadSchema = z.object({
  lines: z.array(draftLineSchema),
  paymentMethod: z.enum(PAYMENT_METHODS),
  cashReceivedText: z.string(),
  correction: correctionSchema.nullable().default(null),
});

export type HeldSalePayload = z.infer<typeof heldSalePayloadSchema>;

export type HeldSale = HeldSalePayload & {
  id: string;
  createdAt: number;
  /** Momento en que se pausó. De aquí sale el tiempo en pausa. */
  updatedAt: number;
};

/** Lee lo guardado en la base de datos. Devuelve null si está dañado, para no romper la app. */
export function parseHeldSalePayload(json: string): HeldSalePayload | null {
  try {
    const result = heldSalePayloadSchema.safeParse(JSON.parse(json));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}