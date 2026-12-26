import type { ShiftSummary } from './shift-summary';

export type Trend = 'up' | 'down' | 'same';

export type MetricComparison = {
  current: number;
  previous: number;
  /** Actual menos anterior. */
  difference: number;
  /** Cambio en porcentaje con un decimal. Null si el valor anterior era cero. */
  percent: number | null;
  trend: Trend;
};

export function compareMetric(current: number, previous: number): MetricComparison {
  const difference = current - previous;
  const percent =
    previous === 0 ? null : Math.round((difference / Math.abs(previous)) * 1000) / 10;
  const trend: Trend = difference === 0 ? 'same' : difference > 0 ? 'up' : 'down';
  return { current, previous, difference, percent, trend };
}

export type ShiftComparison = {
  salesTotal: MetricComparison;
  salesCount: MetricComparison;
  netProfit: MetricComparison;
};

export function compareShifts(current: ShiftSummary, previous: ShiftSummary): ShiftComparison {
  return {
    salesTotal: compareMetric(current.salesTotal, previous.salesTotal),
    salesCount: compareMetric(current.salesCount, previous.salesCount),
    netProfit: compareMetric(current.netProfit, previous.netProfit),
  };
}