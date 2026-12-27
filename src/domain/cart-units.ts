export type LineRef = { presentationId: string; quantityMilli: number };

/** Dice a qué producto pertenece una presentación. Devuelve undefined si ya no existe. */
export type ProductLookup = (presentationId: string) => string | undefined;

/** Unidades de cada producto en la venta, sumando todas sus presentaciones (en milésimas). */
export function unitsByProduct(
  lines: readonly LineRef[],
  productIdOf: ProductLookup,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const line of lines) {
    const productId = productIdOf(line.presentationId);
    if (productId !== undefined) {
      totals.set(productId, (totals.get(productId) ?? 0) + line.quantityMilli);
    }
  }
  return totals;
}

/** Última línea agregada de un producto, o null si el producto no está en la venta. */
export function lastLineOfProduct<T extends LineRef>(
  lines: readonly T[],
  productIdOf: ProductLookup,
  productId: string,
): T | null {
  for (let position = lines.length - 1; position >= 0; position -= 1) {
    const line = lines[position];
    if (line && productIdOf(line.presentationId) === productId) {
      return line;
    }
  }
  return null;
}

/** Cantidad que queda en una línea al quitarle una unidad. Si queda menos de una unidad, se quita entera. */
export function quantityAfterRemovingOne(quantityMilli: number): number {
  return quantityMilli > 1000 ? quantityMilli - 1000 : 0;
}