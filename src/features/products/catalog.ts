import type { ProductWithPresentations } from '@/domain/models/product';
import { normalizeText, uniqueCategories } from '@/lib/text';

export function categoriesOf(items: readonly ProductWithPresentations[]): string[] {
  return uniqueCategories(items.map((item) => item.category));
}

/** Filtra por texto (ignora tildes y mayúsculas) y por categoría. */
export function filterCatalog(
  items: readonly ProductWithPresentations[],
  query: string,
  category: string | null,
): ProductWithPresentations[] {
  const needle = normalizeText(query);
  const wantedCategory = category === null ? null : normalizeText(category);

  return items.filter((item) => {
    if (wantedCategory !== null && normalizeText(item.category ?? '') !== wantedCategory) {
      return false;
    }
    return needle === '' || normalizeText(item.name).includes(needle);
  });
}