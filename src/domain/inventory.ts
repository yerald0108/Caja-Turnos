export type StockLevel = 'out' | 'low' | 'ok';

/** Estado del stock: agotado, poco (igual o por debajo del mínimo) o normal. */
export function stockLevel(stockMilli: number, minStockMilli: number): StockLevel {
  if (stockMilli <= 0) {
    return 'out';
  }
  if (minStockMilli > 0 && stockMilli <= minStockMilli) {
    return 'low';
  }
  return 'ok';
}

export type BalancedEntry<T> = T & {
  /** Stock que quedó después de este movimiento, en milésimas de unidad base. */
  balanceAfterMilli: number;
};

/**
 * Agrega el saldo después de cada movimiento. La lista debe venir de más nuevo a más antiguo
 * y empezar en el movimiento más reciente: el saldo del primero es el stock actual.
 */
export function withRunningBalance<T extends { quantityMilli: number }>(
  newestFirst: readonly T[],
  currentStockMilli: number,
): BalancedEntry<T>[] {
  let balance = currentStockMilli;
  return newestFirst.map((movement) => {
    const entry: BalancedEntry<T> = { ...movement, balanceAfterMilli: balance };
    balance -= movement.quantityMilli;
    return entry;
  });
}