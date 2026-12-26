export type ExpectedCashInput = {
  openingCash: number;
  /** Ventas cobradas en efectivo, sin las anuladas. */
  cashSales: number;
  /** Dinero que entró a la caja sin ser venta. */
  cashIn: number;
  /** Dinero que salió de la caja: proveedores, retiros, gastos. */
  cashOut: number;
};

export function expectedCash(input: ExpectedCashInput): number {
  return input.openingCash + input.cashSales + input.cashIn - input.cashOut;
}

export type ReconciliationStatus = 'balanced' | 'short' | 'over';

export type Reconciliation = {
  status: ReconciliationStatus;
  /** Contado menos esperado. Negativo es faltante, positivo es sobrante. */
  difference: number;
  /** Valor absoluto de la diferencia, listo para mostrar. */
  amount: number;
};

/** Estado de la caja a partir de la diferencia (contado menos esperado). */
export function statusFromDifference(difference: number): ReconciliationStatus {
  if (difference === 0) {
    return 'balanced';
  }
  return difference < 0 ? 'short' : 'over';
}

/** Sirve para el cierre de caja y también para comparar la caja inicial con el cierre anterior. */
export function reconcile(expected: number, counted: number): Reconciliation {
  const difference = counted - expected;
  return {
    status: statusFromDifference(difference),
    difference,
    amount: Math.abs(difference),
  };
}