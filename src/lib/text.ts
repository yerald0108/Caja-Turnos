/** Minúsculas, sin tildes y sin espacios sobrantes. Sirve para buscar y comparar. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Lista de categorías sin repetidos (ignora mayúsculas y tildes), ordenada alfabéticamente. */
export function uniqueCategories(names: readonly (string | null)[]): string[] {
  const byKey = new Map<string, string>();
  for (const name of names) {
    const clean = name?.trim();
    if (!clean) {
      continue;
    }
    const key = normalizeText(clean);
    if (!byKey.has(key)) {
      byKey.set(key, clean);
    }
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, 'es'));
}