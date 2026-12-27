import type { PaymentMethod } from '../constants/payment-methods';
import { normalizeText } from '../lib/text';
import { milliToMoney } from './money';
import { lineCostMilli } from './pricing';
import { netProfit } from './profit';
import { compareMetric, type MetricComparison } from './shift-comparison';

const DAY_MS = 86_400_000;

// ---------- Datos de entrada ----------

export type StatSale = {
  createdAt: number;
  paymentMethod: PaymentMethod;
  total: number;
  /** Costo de la venta, en milésimas de CUP. */
  totalCostMilli: number;
};

export type StatItem = {
  saleId: string;
  createdAt: number;
  productId: string;
  productName: string;
  category: string | null;
  baseUnit: string;
  lineTotal: number;
  /** Costo de la línea, en milésimas de CUP. */
  lineCostMilli: number;
};

export type StatWaste = {
  quantityMilli: number;
  costPerBaseMilli: number;
  createdAt: number;
};

export type StockProduct = {
  id: string;
  name: string;
  stockMilli: number;
  baseUnit: string;
};

// ---------- Fechas ----------

export function startOfDay(ms: number): number {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function addDays(ms: number, days: number): number {
  const date = new Date(ms);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export type PeriodRange = {
  /** Primer instante del periodo (inclusive). */
  start: number;
  /** Instante en que termina el periodo (no inclusive): el inicio de mañana. */
  end: number;
  /** Inicio del periodo anterior, de la misma duración. */
  previousStart: number;
};

/** Los últimos `days` días, contando hoy. */
export function periodRange(now: number, days: number): PeriodRange {
  const end = addDays(startOfDay(now), 1);
  const start = addDays(end, -days);
  return { start, end, previousStart: addDays(start, -days) };
}

// ---------- Resumen del periodo ----------

export type PeriodSummary = {
  total: number;
  count: number;
  averageTicket: number;
  costOfSales: number;
  wasteCost: number;
  grossProfit: number;
  netProfit: number;
};

export function summarizePeriod(
  sales: readonly StatSale[],
  wastes: readonly StatWaste[],
): PeriodSummary {
  const total = sales.reduce((sum, sale) => sum + sale.total, 0);
  const count = sales.length;
  const costOfSales = milliToMoney(sales.reduce((sum, sale) => sum + sale.totalCostMilli, 0));
  const wasteCost = milliToMoney(
    wastes.reduce(
      (sum, waste) => sum + lineCostMilli(Math.abs(waste.quantityMilli), waste.costPerBaseMilli),
      0,
    ),
  );

  return {
    total,
    count,
    averageTicket: count === 0 ? 0 : Math.round(total / count),
    costOfSales,
    wasteCost,
    grossProfit: total - costOfSales,
    netProfit: netProfit(total, costOfSales, wasteCost),
  };
}

// ---------- Tendencia por día o por semana ----------

export type TrendPoint = {
  startMs: number;
  label: string;
  total: number;
  profit: number;
  count: number;
};

/** Hasta 31 días se muestra por día; más que eso, por semana. */
export function bucketDaysFor(days: number): number {
  return days <= 31 ? 1 : 7;
}

const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function trendLabel(startMs: number, bucketDays: number, bucketCount: number): string {
  const date = new Date(startMs);
  if (bucketDays > 1) {
    return `${date.getDate()}/${date.getMonth() + 1}`;
  }
  if (bucketCount <= 7) {
    return WEEKDAY_SHORT[date.getDay()] ?? '';
  }
  return String(date.getDate());
}

export function buildTrend(sales: readonly StatSale[], start: number, days: number): TrendPoint[] {
  const bucketDays = bucketDaysFor(days);
  const bucketCount = Math.ceil(days / bucketDays);
  const buckets = Array.from({ length: bucketCount }, (_, position) => ({
    startMs: addDays(start, position * bucketDays),
    total: 0,
    costMilli: 0,
    count: 0,
  }));

  for (const sale of sales) {
    const dayIndex = Math.round((startOfDay(sale.createdAt) - start) / DAY_MS);
    const bucket = buckets[Math.floor(dayIndex / bucketDays)];
    if (dayIndex >= 0 && bucket) {
      bucket.total += sale.total;
      bucket.costMilli += sale.totalCostMilli;
      bucket.count += 1;
    }
  }

  return buckets.map((bucket) => ({
    startMs: bucket.startMs,
    label: trendLabel(bucket.startMs, bucketDays, bucketCount),
    total: bucket.total,
    profit: bucket.total - milliToMoney(bucket.costMilli),
    count: bucket.count,
  }));
}

// ---------- Horas y días de la semana ----------

/** Posición del valor más alto, o null si todos son cero. Si hay empate gana el primero. */
export function peakIndex(values: readonly number[]): number | null {
  let best = -1;
  let bestValue = 0;
  values.forEach((value, position) => {
    if (value > bestValue) {
      bestValue = value;
      best = position;
    }
  });
  return best >= 0 ? best : null;
}

/** 0 -> "12 am", 15 -> "3 pm". */
export function formatHour(hour: number): string {
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve} ${hour < 12 ? 'am' : 'pm'}`;
}

/** 15 -> "3 pm - 4 pm". */
export function formatHourRange(hour: number): string {
  return `${formatHour(hour)} - ${formatHour((hour + 1) % 24)}`;
}

export function salesByHour(sales: readonly StatSale[]): { count: number[]; total: number[] } {
  const count = new Array<number>(24).fill(0);
  const total = new Array<number>(24).fill(0);
  for (const sale of sales) {
    const hour = new Date(sale.createdAt).getHours();
    count[hour] += 1;
    total[hour] += sale.total;
  }
  return { count, total };
}

export const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;
export const WEEKDAY_NAMES = [
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
  'domingo',
] as const;

/** Ventas por día de la semana, empezando en lunes. */
export function salesByWeekday(sales: readonly StatSale[]): { count: number[]; total: number[] } {
  const count = new Array<number>(7).fill(0);
  const total = new Array<number>(7).fill(0);
  for (const sale of sales) {
    const position = (new Date(sale.createdAt).getDay() + 6) % 7;
    count[position] += 1;
    total[position] += sale.total;
  }
  return { count, total };
}

export function paymentSplit(sales: readonly StatSale[]): { cash: number; transfer: number } {
  let cash = 0;
  let transfer = 0;
  for (const sale of sales) {
    if (sale.paymentMethod === 'cash') {
      cash += sale.total;
    } else {
      transfer += sale.total;
    }
  }
  return { cash, transfer };
}

// ---------- Productos y categorías ----------

export type ProductStat = {
  productId: string;
  name: string;
  baseUnit: string;
  total: number;
  profit: number;
  salesCount: number;
};

export function aggregateProducts(items: readonly StatItem[]): ProductStat[] {
  const byProduct = new Map<
    string,
    { name: string; baseUnit: string; total: number; costMilli: number; sales: Set<string> }
  >();

  for (const item of items) {
    let entry = byProduct.get(item.productId);
    if (!entry) {
      entry = {
        name: item.productName,
        baseUnit: item.baseUnit,
        total: 0,
        costMilli: 0,
        sales: new Set<string>(),
      };
      byProduct.set(item.productId, entry);
    }
    entry.total += item.lineTotal;
    entry.costMilli += item.lineCostMilli;
    entry.sales.add(item.saleId);
  }

  return [...byProduct.entries()].map(([productId, entry]) => ({
    productId,
    name: entry.name,
    baseUnit: entry.baseUnit,
    total: entry.total,
    profit: entry.total - milliToMoney(entry.costMilli),
    salesCount: entry.sales.size,
  }));
}

export function topProducts(
  stats: readonly ProductStat[],
  by: 'total' | 'profit',
  limit: number,
): ProductStat[] {
  return [...stats]
    .sort((a, b) => b[by] - a[by] || a.name.localeCompare(b.name, 'es'))
    .slice(0, limit);
}

export const NO_CATEGORY = 'Sin categoría';

export type CategoryTotal = { name: string; total: number };

export function categoryTotals(items: readonly StatItem[]): CategoryTotal[] {
  const byKey = new Map<string, CategoryTotal>();
  for (const item of items) {
    const label = item.category?.trim() ? item.category.trim() : NO_CATEGORY;
    const key = normalizeText(label);
    const entry = byKey.get(key);
    if (entry) {
      entry.total += item.lineTotal;
    } else {
      byKey.set(key, { name: label, total: item.lineTotal });
    }
  }
  return [...byKey.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'es'));
}

/** Deja las `max - 1` mayores y junta el resto en "Otras". */
export function limitEntries(entries: readonly CategoryTotal[], max: number): CategoryTotal[] {
  if (entries.length <= max) {
    return [...entries];
  }
  const head = entries.slice(0, max - 1);
  const rest = entries.slice(max - 1).reduce((sum, entry) => sum + entry.total, 0);
  return [...head, { name: 'Otras', total: rest }];
}

export type ProductPeak = {
  productId: string;
  name: string;
  /** En cuántas ventas distintas aparece el producto. */
  totalSales: number;
  peakHour: number;
  /** Ventas del producto en su hora pico. */
  peakSales: number;
};

/** La hora en que más se vende cada producto, para los más vendidos. */
export function productPeaks(items: readonly StatItem[], limit: number): ProductPeak[] {
  const byProduct = new Map<string, { name: string; hourBySale: Map<string, number> }>();

  for (const item of items) {
    let entry = byProduct.get(item.productId);
    if (!entry) {
      entry = { name: item.productName, hourBySale: new Map<string, number>() };
      byProduct.set(item.productId, entry);
    }
    entry.hourBySale.set(item.saleId, new Date(item.createdAt).getHours());
  }

  const peaks: ProductPeak[] = [];
  for (const [productId, entry] of byProduct) {
    const hours = new Array<number>(24).fill(0);
    for (const hour of entry.hourBySale.values()) {
      hours[hour] += 1;
    }
    const peak = peakIndex(hours);
    if (peak !== null) {
      peaks.push({
        productId,
        name: entry.name,
        totalSales: entry.hourBySale.size,
        peakHour: peak,
        peakSales: hours[peak],
      });
    }
  }

  return peaks
    .sort((a, b) => b.totalSales - a.totalSales || a.name.localeCompare(b.name, 'es'))
    .slice(0, limit);
}

/** Productos con stock que no se vendieron en el periodo. */
export function productsWithoutSales(
  products: readonly StockProduct[],
  items: readonly StatItem[],
  limit: number,
): StockProduct[] {
  const sold = new Set(items.map((item) => item.productId));
  return products
    .filter((product) => product.stockMilli > 0 && !sold.has(product.id))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .slice(0, limit);
}

/** Porcentajes enteros que siempre suman 100. */
export function percentShares(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    return values.map(() => 0);
  }

  const raw = values.map((value) => (value / total) * 100);
  const shares = raw.map((value) => Math.floor(value));
  let remainder = 100 - shares.reduce((sum, value) => sum + value, 0);

  const order = raw
    .map((value, position) => ({ position, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.position - b.position);

  for (const { position } of order) {
    if (remainder <= 0) {
      break;
    }
    shares[position] += 1;
    remainder -= 1;
  }
  return shares;
}

// ---------- Todo junto ----------

export type StatisticsInput = {
  now: number;
  days: number;
  /** Ventas cobradas del periodo y del anterior. */
  sales: readonly StatSale[];
  /** Productos vendidos en el periodo. */
  items: readonly StatItem[];
  /** Mermas del periodo y del anterior. */
  wastes: readonly StatWaste[];
  products: readonly StockProduct[];
};

export type Statistics = {
  days: number;
  bucketDays: number;
  current: PeriodSummary;
  previous: PeriodSummary;
  totalDelta: MetricComparison;
  countDelta: MetricComparison;
  profitDelta: MetricComparison;
  trend: TrendPoint[];
  payment: { cash: number; transfer: number };
  categories: CategoryTotal[];
  hours: { count: number[]; total: number[] };
  weekdays: { count: number[]; total: number[] };
  topBySales: ProductStat[];
  topByProfit: ProductStat[];
  productPeaks: ProductPeak[];
  withoutSales: StockProduct[];
};

const TOP_LIMIT = 8;

export function buildStatistics(input: StatisticsInput): Statistics {
  const range = periodRange(input.now, input.days);
  const inCurrent = (ms: number) => ms >= range.start && ms < range.end;
  const inPrevious = (ms: number) => ms >= range.previousStart && ms < range.start;

  const sales = input.sales.filter((sale) => inCurrent(sale.createdAt));
  const previousSales = input.sales.filter((sale) => inPrevious(sale.createdAt));
  const wastes = input.wastes.filter((waste) => inCurrent(waste.createdAt));
  const previousWastes = input.wastes.filter((waste) => inPrevious(waste.createdAt));
  const items = input.items.filter((item) => inCurrent(item.createdAt));

  const current = summarizePeriod(sales, wastes);
  const previous = summarizePeriod(previousSales, previousWastes);
  const products = aggregateProducts(items);

  return {
    days: input.days,
    bucketDays: bucketDaysFor(input.days),
    current,
    previous,
    totalDelta: compareMetric(current.total, previous.total),
    countDelta: compareMetric(current.count, previous.count),
    profitDelta: compareMetric(current.netProfit, previous.netProfit),
    trend: buildTrend(sales, range.start, input.days),
    payment: paymentSplit(sales),
    categories: categoryTotals(items),
    hours: salesByHour(sales),
    weekdays: salesByWeekday(sales),
    topBySales: topProducts(products, 'total', TOP_LIMIT),
    topByProfit: topProducts(products, 'profit', TOP_LIMIT),
    productPeaks: productPeaks(items, TOP_LIMIT),
    withoutSales: productsWithoutSales(input.products, items, TOP_LIMIT),
  };
}