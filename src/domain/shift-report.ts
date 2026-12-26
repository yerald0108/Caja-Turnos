import type { StockMovementType } from '../constants/stock-reasons';
import type { ShiftStockEvent } from './models/shift-report';
import { milliToMoney } from './money';
import { lineCostMilli } from './pricing';

type CostedEvent = Pick<ShiftStockEvent, 'quantityMilli' | 'costPerBaseMilli'>;

/** Costo de un movimiento, en milésimas de CUP (sin redondear a pesos). */
export function stockEventCostMilli(event: CostedEvent): number {
  return lineCostMilli(Math.abs(event.quantityMilli), event.costPerBaseMilli);
}

/** Costo total de varias mermas en pesos. Se acumula en milésimas y se redondea una sola vez. */
export function wasteTotalCost(events: readonly CostedEvent[]): number {
  return milliToMoney(events.reduce((sum, event) => sum + stockEventCostMilli(event), 0));
}

/** Separa las mermas de las demás entradas y salidas de inventario. */
export function splitStockEvents<T extends { type: StockMovementType }>(
  events: readonly T[],
): { wastes: T[]; inventory: T[] } {
  return {
    wastes: events.filter((event) => event.type === 'waste'),
    inventory: events.filter((event) => event.type !== 'waste'),
  };
}

/** Porcentaje (0 a 100) que representa un valor respecto al mayor, con un mínimo visible para las barras. */
export function shareOfMax(value: number, max: number): number {
  if (max <= 0 || value <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(4, Math.round((value / max) * 100)));
}