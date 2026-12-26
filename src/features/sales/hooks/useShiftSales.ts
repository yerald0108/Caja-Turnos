import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadShiftSales, type SaleListEntry } from '@/services/sale.service';

/** Ventas de un turno. Se recargan cada vez que la pantalla vuelve a estar visible. */
export function useShiftSales(shiftId: string) {
  const [entries, setEntries] = useState<SaleListEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setEntries(await loadShiftSales(shiftId));
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [shiftId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { entries, error, reload };
}