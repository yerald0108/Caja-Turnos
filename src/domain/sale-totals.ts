import { lineCostMilli, lineTotal } from './pricing';
import { toBaseQuantity } from './units';

/** Una línea del carrito, con todo lo necesario para calcularla. */
export type CartLineInput = {
  productId: string;
  presentationId: string;
  productName: string;
  presentationName: string;
  quantityMilli: number;
  unitPrice: number;
  /** Unidades base que contiene una presentación, en milésimas. */
  presentationBaseMilli: number;
  costPerBaseMilli: number;
};

export type PricedLine = CartLineInput & {
  baseQuantityMilli: number;
  /** Lo que paga el cliente por esta línea, en CUP enteros. */
  lineTotal: number;
  /** Costo de la línea, en milésimas de CUP. */
  lineCostMilli: number;
  /** Ganancia de la línea, en milésimas de CUP. */
  profitMilli: number;
};

export type CartTotals = {
  lines: PricedLine[];
  /** Lo que paga el cliente, en CUP enteros. */
  total: number;
  /** Costo total, en milésimas de CUP. */
  totalCostMilli: number;
  /** Ganancia total, en milésimas de CUP. */
  profitMilli: number;
};

export function priceLine(line: CartLineInput): PricedLine {
  const baseQuantityMilli = toBaseQuantity(line.presentationBaseMilli, line.quantityMilli);
  const total = lineTotal(line.unitPrice, line.quantityMilli);
  const costMilli = lineCostMilli(baseQuantityMilli, line.costPerBaseMilli);
  return {
    ...line,
    baseQuantityMilli,
    lineTotal: total,
    lineCostMilli: costMilli,
    profitMilli: total * 1000 - costMilli,
  };
}

export function priceCart(lines: readonly CartLineInput[]): CartTotals {
  const priced = lines.map(priceLine);
  const total = priced.reduce((sum, line) => sum + line.lineTotal, 0);
  const totalCostMilli = priced.reduce((sum, line) => sum + line.lineCostMilli, 0);
  return { lines: priced, total, totalCostMilli, profitMilli: total * 1000 - totalCostMilli };
}

export type StockShortage = {
  productId: string;
  productName: string;
  requiredMilli: number;
  availableMilli: number;
};

/** Productos del carrito cuyo stock no alcanza. Suma todas las líneas del mismo producto. */
export function findStockShortages(
  lines: readonly PricedLine[],
  stockByProduct: ReadonlyMap<string, number>,
): StockShortage[] {
  const required = new Map<string, { name: string; milli: number }>();

  for (const line of lines) {
    const entry = required.get(line.productId);
    if (entry) {
      entry.milli += line.baseQuantityMilli;
    } else {
      required.set(line.productId, { name: line.productName, milli: line.baseQuantityMilli });
    }
  }

  const shortages: StockShortage[] = [];
  for (const [productId, { name, milli }] of required) {
    const available = stockByProduct.get(productId) ?? 0;
    if (milli > available) {
      shortages.push({
        productId,
        productName: name,
        requiredMilli: milli,
        availableMilli: available,
      });
    }
  }
  return shortages;
}