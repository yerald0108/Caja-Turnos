import { BILL_DENOMINATIONS } from '../constants/denominations';

export type ChangeResult =
  | { ok: true; change: number }
  | { ok: false; missing: number };

/** Vuelto a entregar, o cuánto falta si el cliente pagó menos que el total. */
export function calculateChange(total: number, cashReceived: number): ChangeResult {
  if (cashReceived >= total) {
    return { ok: true, change: cashReceived - total };
  }
  return { ok: false, missing: total - cashReceived };
}

/** Montos de pago rápido: el total exacto y los billetes siguientes que lo cubren. */
export function suggestCashAmounts(total: number, limit = 3): number[] {
  const bigger = BILL_DENOMINATIONS.filter((denomination) => denomination > total).slice(0, limit);
  return [total, ...bigger];
}