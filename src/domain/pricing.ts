import { divideRound } from './money';
import { MILLI } from './quantity';

/** Total en CUP de vender `quantityMilli` de una presentación a `unitPrice`. */
export function lineTotal(unitPrice: number, quantityMilli: number): number {
  return divideRound(unitPrice * quantityMilli, MILLI);
}

/** Costo de una cantidad de unidad base, en milésimas de CUP (no se redondea a pesos). */
export function lineCostMilli(baseQuantityMilli: number, costPerBaseMilli: number): number {
  return divideRound(baseQuantityMilli * costPerBaseMilli, MILLI);
}

/** Costo de una presentación completa (una libra, una cajetilla), en milésimas de CUP. */
export function presentationCostMilli(
  presentationBaseMilli: number,
  costPerBaseMilli: number,
): number {
  return lineCostMilli(presentationBaseMilli, costPerBaseMilli);
}

/** Ganancia por cada presentación vendida, en milésimas de CUP. */
export function presentationProfitMilli(
  price: number,
  presentationBaseMilli: number,
  costPerBaseMilli: number,
): number {
  return price * MILLI - presentationCostMilli(presentationBaseMilli, costPerBaseMilli);
}

/** Verdadero si la presentación se vende por menos de lo que cuesta. */
export function isBelowCost(
  price: number,
  presentationBaseMilli: number,
  costPerBaseMilli: number,
): boolean {
  return presentationProfitMilli(price, presentationBaseMilli, costPerBaseMilli) < 0;
}