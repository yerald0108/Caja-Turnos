export const BILL_DENOMINATIONS = [
  1, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000,
] as const;

export type Denomination = (typeof BILL_DENOMINATIONS)[number];

/** Las mismas denominaciones, de mayor a menor. Es el orden en que se cuentan los billetes. */
export const BILL_DENOMINATIONS_DESC: readonly Denomination[] = [...BILL_DENOMINATIONS].reverse();

/** Máximo de billetes por denominación en el contador. */
export const MAX_BILL_COUNT = 9999;

export function isDenomination(value: number): value is Denomination {
  return (BILL_DENOMINATIONS as readonly number[]).includes(value);
}