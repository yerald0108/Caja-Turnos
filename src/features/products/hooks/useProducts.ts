import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { ProductWithPresentations } from '@/domain/models/product';
import { loadCatalog } from '@/services/product.service';

/** Catálogo de productos activos. Se recarga cada vez que la pantalla vuelve a estar visible. */
export function useCatalog() {
  const [items, setItems] = useState<ProductWithPresentations[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await loadCatalog());
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { items, error, reload: load };
}