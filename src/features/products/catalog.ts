import { matchesSearch } from '@/domain/catalog-search';
import type { ProductWithPresentations } from '@/domain/models/product';
import { normalizeText, uniqueCategories } from '@/lib/text';

export function categoriesOf(items: readonly ProductWithPresentations[]): string[] {
  return uniqueCategories(items.map((item) => item.category));
}

/** Filtra por texto o precio (ver `matchesSearch`) y por categoría. */
export function filterCatalog(
  items: readonly ProductWithPresentations[],
  query: string,
  category: string | null,
): ProductWithPresentations[] {
  const wantedCategory = category === null ? null : normalizeText(category);

  return items.filter((item) => {
    if (wantedCategory !== null && normalizeText(item.category ?? '') !== wantedCategory) {
      return false;
    }
    return matchesSearch(item, query);
  });
}