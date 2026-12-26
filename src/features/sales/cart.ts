import type { Correction, DraftLine } from '@/domain/models/held-sale';
import type { Presentation } from '@/domain/models/presentation';
import type { ProductWithPresentations } from '@/domain/models/product';
import { isMoneyInput, parseMoneyInput } from '@/domain/money';
import { priceCart, type CartLineInput, type CartTotals } from '@/domain/sale-totals';
import { toBaseQuantity } from '@/domain/units';

export type CatalogEntry = {
  product: ProductWithPresentations;
  presentation: Presentation;
};

/** Busca rápido una presentación y su producto por el id de la presentación. */
export type CatalogIndex = ReadonlyMap<string, CatalogEntry>;

export function buildCatalogIndex(items: readonly ProductWithPresentations[]): CatalogIndex {
  const index = new Map<string, CatalogEntry>();
  for (const product of items) {
    for (const presentation of product.presentations) {
      index.set(presentation.id, { product, presentation });
    }
  }
  return index;
}

export type ResolvedCart = {
  totals: CartTotals;
  /** Líneas cuya presentación ya no existe en el catálogo (producto archivado, por ejemplo). */
  missing: DraftLine[];
};

/** Convierte las líneas del carrito en líneas con precio, costo y total, usando el catálogo actual. */
export function resolveCart(draft: readonly DraftLine[], index: CatalogIndex): ResolvedCart {
  const inputs: CartLineInput[] = [];
  const missing: DraftLine[] = [];

  for (const line of draft) {
    const entry = index.get(line.presentationId);
    if (!entry) {
      missing.push(line);
      continue;
    }
    inputs.push({
      productId: entry.product.id,
      presentationId: entry.presentation.id,
      productName: entry.product.name,
      presentationName: entry.presentation.name,
      quantityMilli: line.quantityMilli,
      unitPrice: entry.presentation.price,
      presentationBaseMilli: entry.presentation.baseQuantityMilli,
      costPerBaseMilli: entry.product.costPerBaseMilli,
    });
  }

  return { totals: priceCart(inputs), missing };
}

/** Unidades base de un producto que ya están en el carrito, en milésimas. */
export function baseQuantityInCart(
  draft: readonly DraftLine[],
  index: CatalogIndex,
  productId: string,
): number {
  let total = 0;
  for (const line of draft) {
    const entry = index.get(line.presentationId);
    if (entry && entry.product.id === productId) {
      total += toBaseQuantity(entry.presentation.baseQuantityMilli, line.quantityMilli);
    }
  }
  return total;
}

/** Unidades base que la venta original ya tenía descontadas de un producto, en milésimas. */
export function creditFor(correction: Correction | null, productId: string): number {
  return correction?.creditByProduct[productId] ?? 0;
}

/**
 * Stock por producto. Al corregir una venta se suma lo que la original ya descontó,
 * porque esa cantidad vuelve al inventario cuando se cobra la corrección.
 */
export function stockByProduct(
  items: readonly ProductWithPresentations[],
  correction: Correction | null = null,
): Map<string, number> {
  return new Map<string, number>(
    items.map((item): [string, number] => [item.id, item.stockMilli + creditFor(correction, item.id)]),
  );
}

/** Lo que escribió el cajero en "Paga con". Null si está vacío o no es un monto válido. */
export function parseCashReceived(text: string): number | null {
  return isMoneyInput(text) ? parseMoneyInput(text) : null;
}