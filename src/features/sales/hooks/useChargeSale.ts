import { useCallback, useRef, useState } from 'react';
import { notifyDialog } from '@/components/dialog/dialog';
import type { PaymentMethod } from '@/constants/payment-methods';
import { useCartStore } from '@/features/sales/store/cart.store';
import { haptics } from '@/lib/haptics';
import { completeSale, type CompletedSale } from '@/services/sale.service';

type Options = {
  shiftId: string;
  /** Se llama cuando cambian los datos (venta cobrada o error) para recargar el catálogo. */
  onChanged: () => void;
};

/**
 * Cobra la venta en curso. Lo usan la hoja "Venta actual" y la barra de cobro rápido.
 * Devuelve la venta cobrada, o null si algo falló (el error ya se mostró al usuario).
 */
export function useChargeSale({ shiftId, onChanged }: Options) {
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  const charge = useCallback(
    async (
      paymentMethod: PaymentMethod,
      cashReceived: number | null,
    ): Promise<CompletedSale | null> => {
      // Evita cobrar dos veces si se toca el botón rápido.
      if (busy.current) {
        return null;
      }
      busy.current = true;
      setSaving(true);

      const { lines, activeHeldId, correction } = useCartStore.getState();
      try {
        const result = await completeSale({
          shiftId,
          paymentMethod,
          cashReceived: paymentMethod === 'cash' ? cashReceived : null,
          lines,
          heldSaleId: activeHeldId,
          correctingSaleId: correction?.saleId ?? null,
        });
        haptics.success();
        useCartStore.getState().finishSale();
        onChanged();
        return result;
      } catch (error: unknown) {
        haptics.error();
        onChanged();
        void notifyDialog({
          title: 'No se pudo cobrar',
          message: error instanceof Error ? error.message : 'Intenta de nuevo.',
          tone: 'danger',
        });
        return null;
      } finally {
        busy.current = false;
        setSaving(false);
      }
    },
    [shiftId, onChanged],
  );

  return { saving, charge };
}