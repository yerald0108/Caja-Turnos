import { expectedCash } from './cash-reconciliation';
import { isMoneyInput, parseMoneyInput } from './money';

// ---------- Fondo inicial ----------

export type OpeningCashResult =
  | { ok: true; amount: number }
  | { ok: false; reason: 'empty' | 'invalid' };

/** Lee el fondo inicial del cierre. No puede quedar vacío: si estaba vacía, se escribe 0. */
export function parseOpeningCash(text: string): OpeningCashResult {
  if (text.trim() === '') {
    return { ok: false, reason: 'empty' };
  }
  if (!isMoneyInput(text)) {
    return { ok: false, reason: 'invalid' };
  }
  const amount = parseMoneyInput(text);
  return amount === null ? { ok: false, reason: 'invalid' } : { ok: true, amount };
}

// ---------- Retiros o pagos en efectivo ----------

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

// ---------- Dólares y euros ----------

export type ForeignCash = {
  /** Cantidad de dólares o euros recogidos. */
  amount: number;
  /** Cuántos CUP vale uno. */
  rate: number;
  /** Valor total en CUP: cantidad por tasa. */
  cupValue: number;
};

export type ForeignCashResult =
  | { ok: true; value: ForeignCash }
  | { ok: false; field: 'amount' | 'rate'; reason: 'invalid' | 'missing-rate' };

/**
 * Lee la cantidad y la tasa de cambio de una moneda extranjera.
 * La cantidad vacía es cero. La tasa vacía es válida mientras la cantidad sea cero.
 */
export function parseForeignCash(amountText: string, rateText: string): ForeignCashResult {
  const rateEmpty = rateText.trim() === '';
  if (!rateEmpty && !isMoneyInput(rateText)) {
    return { ok: false, field: 'rate', reason: 'invalid' };
  }
  const rate = rateEmpty ? 0 : (parseMoneyInput(rateText) ?? 0);

  const amountEmpty = amountText.trim() === '';
  if (!amountEmpty && !isMoneyInput(amountText)) {
    return { ok: false, field: 'amount', reason: 'invalid' };
  }
  const amount = amountEmpty ? 0 : (parseMoneyInput(amountText) ?? 0);

  if (amount > 0 && rate <= 0) {
    return { ok: false, field: 'rate', reason: 'missing-rate' };
  }

  const cupValue = amount * rate;
  if (!Number.isSafeInteger(cupValue)) {
    return { ok: false, field: 'amount', reason: 'invalid' };
  }
  return { ok: true, value: { amount, rate, cupValue } };
}

// ---------- Transferencias recibidas ----------

export type ReceivedTransfers =
  | { ok: true; amount: number | null }
  | { ok: false };

/** Lo que el usuario ve en su cuenta. Vacío significa que no lo anotó. */
export function parseReceivedTransfers(text: string): ReceivedTransfers {
  if (text.trim() === '') {
    return { ok: true, amount: null };
  }
  if (!isMoneyInput(text)) {
    return { ok: false };
  }
  const amount = parseMoneyInput(text);
  return amount === null ? { ok: false } : { ok: true, amount };
}

// ---------- Efectivo esperado ----------

export type CloseExpectedInput = {
  openingCash: number;
  cashSales: number;
  cashIn: number;
  /** Salidas de caja ya registradas en el turno. */
  cashOut: number;
  /** Retiros o pagos que se escriben al cerrar y todavía no estaban registrados. */
  extraWithdrawal: number;
  /** Valor en CUP de los dólares y euros recogidos: no están en el cajón en CUP, así que se restan. */
  foreignCup?: number;
};

/** Efectivo en CUP que debería haber en la caja al cerrar. */
export function expectedAtClose(input: CloseExpectedInput): number {
  return expectedCash({
    openingCash: input.openingCash,
    cashSales: input.cashSales,
    cashIn: input.cashIn,
    cashOut: input.cashOut + input.extraWithdrawal + (input.foreignCup ?? 0),
  });
}