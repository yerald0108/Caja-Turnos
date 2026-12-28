import { isMoneyInput, parseMoneyInput } from './money';
import { expectedCash } from './cash-reconciliation';

export type ExtraWithdrawal =
  | { ok: true; amount: number }
  | { ok: false; reason: 'invalid' | 'too-high' };

/**
 * Lee el campo de retiros o pagos en efectivo del cierre.
 * Vacío significa cero. Rechaza lo que no es un monto entero y lo que supera `maxAllowed`.
 */
export function parseExtraWithdrawal(text: string, maxAllowed: number): ExtraWithdrawal {
  if (text.trim() === '') {
    return { ok: true, amount: 0 };
  }
  if (!isMoneyInput(text)) {
    return { ok: false, reason: 'invalid' };
  }
  const amount = parseMoneyInput(text) ?? 0;
  if (amount > maxAllowed) {
    return { ok: false, reason: 'too-high' };
  }
  return { ok: true, amount };
}

export type CloseExpectedInput = {
  openingCash: number;
  cashSales: number;
  cashIn: number;
  /** Salidas de caja ya registradas en el turno. */
  cashOut: number;
  /** Retiros o pagos que se escriben al cerrar y todavía no estaban registrados. */
  extraWithdrawal: number;
};

/** Efectivo que debería haber en la caja al cerrar, contando los retiros escritos en el cierre. */
export function expectedAtClose(input: CloseExpectedInput): number {
  return expectedCash({
    openingCash: input.openingCash,
    cashSales: input.cashSales,
    cashIn: input.cashIn,
    cashOut: input.cashOut + input.extraWithdrawal,
  });
}