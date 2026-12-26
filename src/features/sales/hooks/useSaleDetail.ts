import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadSaleDetail, type SaleDetail } from '@/services/sale.service';

export type SaleDetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; detail: SaleDetail };

/** Detalle de una venta. Se recarga cada vez que la pantalla vuelve a estar visible. */
export function useSaleDetail(saleId: string) {
  const [state, setState] = useState<SaleDetailState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      const detail = await loadSaleDetail(saleId);
      setState(detail ? { status: 'ready', detail } : { status: 'not-found' });
    } catch (e: unknown) {
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [saleId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { state, reload };
}