import { divideRound } from './money';
import { MILLI } from './quantity';

/**
 * Unidades base (en milésimas) que corresponden a `quantityMilli` de una presentación.
 * Sirve para ventas y para compras: 1,5 libras (libra = 16 onzas) = 24 onzas.
 */
export function toBaseQuantity(presentationBaseMilli: number, quantityMilli: number): number {
  return divideRound(presentationBaseMilli * quantityMilli, MILLI);
}

/** Cuántas presentaciones (en milésimas) equivale un stock dado. 40 onzas = 2,5 libras. */
export function stockInPresentation(stockMilli: number, presentationBaseMilli: number): number {
  return divideRound(stockMilli * MILLI, presentationBaseMilli);
}

/**
 * Costo por unidad base (en milésimas de CUP) a partir de lo que costó una compra.
 * Ejemplo: una libra (16 onzas) costó 40 CUP, entonces la onza cuesta 2,5 CUP = 2500.
 */
export function costPerBaseFromPurchase(totalCost: number, baseQuantityMilli: number): number {
  return divideRound(totalCost * MILLI * MILLI, baseQuantityMilli);
}