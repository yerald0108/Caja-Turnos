export function grossProfit(revenue: number, costOfSales: number): number {
  return revenue - costOfSales;
}

/** Ganancia neta = ventas − costo de lo vendido − mermas. */
export function netProfit(revenue: number, costOfSales: number, wasteCost: number): number {
  return revenue - costOfSales - wasteCost;
}

/** Margen en porcentaje con un decimal. Devuelve 0 si no hubo ventas. */
export function marginPercent(profit: number, revenue: number): number {
  if (revenue <= 0) {
    return 0;
  }
  return Math.round((profit / revenue) * 1000) / 10;
}