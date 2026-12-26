import type { PaymentMethod } from '../constants/payment-methods';
import { expectedCash } from './cash-reconciliation';
import { milliToMoney } from './money';
import { lineCostMilli } from './pricing';
import { grossProfit, netProfit } from './profit';

export type SummarySale = {
  status: 'completed' | 'voided';
  paymentMethod: PaymentMethod;
  total: number;
  /** Costo de la venta, en milésimas de CUP. */
  totalCostMilli: number;
};

export type SummaryCashMovement = {
  direction: 'in' | 'out';
  amount: number;
};

/** Movimiento de inventario de tipo merma, tal como se guarda: la cantidad es negativa. */
export type SummaryWaste = {
  quantityMilli: number;
  costPerBaseMilli: number;
};

export type ShiftSummaryInput = {
  openingCash: number;
  sales: readonly SummarySale[];
  cashMovements: readonly SummaryCashMovement[];
  wastes: readonly SummaryWaste[];
};

/** Todos los importes de este resumen están en CUP enteros. */
export type ShiftSummary = {
  openingCash: number;
  salesCount: number;
  voidedCount: number;
  salesTotal: number;
  cashSales: number;
  transferSales: number;
  costOfSales: number;
  grossProfit: number;
  wasteCost: number;
  netProfit: number;
  cashIn: number;
  cashOut: number;
  expectedCash: number;
};

export function buildShiftSummary(input: ShiftSummaryInput): ShiftSummary {
  const completed = input.sales.filter((sale) => sale.status === 'completed');

  const salesTotal = completed.reduce((sum, sale) => sum + sale.total, 0);
  const cashSales = completed
    .filter((sale) => sale.paymentMethod === 'cash')
    .reduce((sum, sale) => sum + sale.total, 0);
  const transferSales = salesTotal - cashSales;

  // Los costos se acumulan en milésimas y se redondean una sola vez, al final.
  const costOfSales = milliToMoney(
    completed.reduce((sum, sale) => sum + sale.totalCostMilli, 0),
  );
  const wasteCost = milliToMoney(
    input.wastes.reduce(
      (sum, waste) => sum + lineCostMilli(Math.abs(waste.quantityMilli), waste.costPerBaseMilli),
      0,
    ),
  );

  const cashIn = input.cashMovements
    .filter((movement) => movement.direction === 'in')
    .reduce((sum, movement) => sum + movement.amount, 0);
  const cashOut = input.cashMovements
    .filter((movement) => movement.direction === 'out')
    .reduce((sum, movement) => sum + movement.amount, 0);

  return {
    openingCash: input.openingCash,
    salesCount: completed.length,
    voidedCount: input.sales.length - completed.length,
    salesTotal,
    cashSales,
    transferSales,
    costOfSales,
    grossProfit: grossProfit(salesTotal, costOfSales),
    wasteCost,
    netProfit: netProfit(salesTotal, costOfSales, wasteCost),
    cashIn,
    cashOut,
    expectedCash: expectedCash({
      openingCash: input.openingCash,
      cashSales,
      cashIn,
      cashOut,
    }),
  };
}