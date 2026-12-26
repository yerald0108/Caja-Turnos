import { useMemo } from 'react';
import type { ProductWithPresentations } from '@/domain/models/product';
import { buildCatalogIndex, resolveCart } from '@/features/sales/cart';
import { useCartStore } from '@/features/sales/store/cart.store';

/** La venta en curso con precios y totales calculados desde el catálogo actual. */
export function useCart(items: readonly ProductWithPresentations[] | null) {
  const lines = useCartStore((state) => state.lines);
  const index = useMemo(() => buildCatalogIndex(items ?? []), [items]);
  const resolved = useMemo(() => resolveCart(lines, index), [lines, index]);

  return { lines, index, resolved };
}