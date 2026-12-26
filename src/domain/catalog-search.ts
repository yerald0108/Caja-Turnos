import { normalizeText } from '../lib/text';
import { isMoneyInput, parseMoneyInput } from './money';

export type SearchableProduct = {
  name: string;
  presentations: readonly { price: number }[];
};

/**
 * Verdadero si el producto coincide con lo escrito en la búsqueda:
 * el nombre contiene el texto (sin importar tildes ni mayúsculas),
 * o el texto es un número igual al precio de alguna presentación.
 */
export function matchesSearch(product: SearchableProduct, query: string): boolean {
  const needle = normalizeText(query);
  if (needle === '') {
    return true;
  }

  if (normalizeText(product.name).includes(needle)) {
    return true;
  }

  if (isMoneyInput(query)) {
    const price = parseMoneyInput(query);
    return price !== null && product.presentations.some((presentation) => presentation.price === price);
  }

  return false;
}