import {
  BILL_DENOMINATIONS,
  MAX_BILL_COUNT,
  isDenomination,
  type Denomination,
} from '../constants/denominations';

/** Cantidad de billetes por denominación. Siempre contiene todas las denominaciones. */
export type CashCounts = Readonly<Record<Denomination, number>>;

export type CountRow = { denomination: Denomination; quantity: number };

export function emptyCounts(): CashCounts {
  const counts = {} as Record<Denomination, number>;
  for (const denomination of BILL_DENOMINATIONS) {
    counts[denomination] = 0;
  }
  return counts;
}

/** Total en CUP de todos los billetes contados. */
export function totalOfCounts(counts: CashCounts): number {
  return BILL_DENOMINATIONS.reduce((sum, d) => sum + d * counts[d], 0);
}

/** Cantidad total de billetes, sin importar su valor. */
export function totalBills(counts: CashCounts): number {
  return BILL_DENOMINATIONS.reduce((sum, d) => sum + counts[d], 0);
}

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 0;
  }
  return Math.min(MAX_BILL_COUNT, Math.max(0, Math.trunc(quantity)));
}

export function setCount(
  counts: CashCounts,
  denomination: Denomination,
  quantity: number,
): CashCounts {
  return { ...counts, [denomination]: clampQuantity(quantity) };
}

export function adjustCount(
  counts: CashCounts,
  denomination: Denomination,
  delta: number,
): CashCounts {
  return setCount(counts, denomination, counts[denomination] + delta);
}

/** Filas para guardar en la base de datos: solo las denominaciones con billetes. */
export function toCountRows(counts: CashCounts): CountRow[] {
  return BILL_DENOMINATIONS.filter((d) => counts[d] > 0).map((d) => ({
    denomination: d,
    quantity: counts[d],
  }));
}

/** Reconstruye el conteo desde la base de datos. Ignora denominaciones desconocidas. */
export function fromCountRows(rows: readonly { denomination: number; quantity: number }[]): CashCounts {
  let counts = emptyCounts();
  for (const row of rows) {
    if (isDenomination(row.denomination)) {
      counts = setCount(counts, row.denomination, row.quantity);
    }
  }
  return counts;
}