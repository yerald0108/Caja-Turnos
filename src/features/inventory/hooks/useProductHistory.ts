import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadProductHistory, type ProductHistory } from '@/services/inventory.service';

export type ProductHistoryState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; history: ProductHistory };

/** Historial de movimientos de un producto. Se recarga cada vez que la pantalla vuelve a estar visible. */
export function useProductHistory(productId: string) {
  const [state, setState] = useState<ProductHistoryState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      const history = await loadProductHistory(productId);
      setState(history ? { status: 'ready', history } : { status: 'not-found' });
    } catch (e: unknown) {
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { state, reload };
}