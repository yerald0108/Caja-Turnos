import type { ProductCountLine } from './models/product-count';
import { parseQuantityInput, quantityToInput } from './quantity';

/** Un producto que se puede contar, con los datos que el inventario tiene de él. */
export type CountCandidate = {
  productId: string;
  name: string;
  baseUnit: string;
  startMilli: number;
  soldMilli: number;
  otherMilli: number;
  expectedMilli: number;
};

/**
 * Un producto entra al conteo si tiene stock, o si tenía o vendió durante el turno
 * (es decir, se agotó). Un producto sin stock que no se movió no aparece.
 */
export function includeInCount(
  candidate: Pick<CountCandidate, 'expectedMilli' | 'startMilli' | 'soldMilli'>,
): boolean {
  return candidate.expectedMilli > 0 || candidate.startMilli > 0 || candidate.soldMilli > 0;
}

export type CountStatus = 'exact' | 'short' | 'over' | 'uncounted';

export function countStatus(expectedMilli: number, countedMilli: number | null): CountStatus {
  if (countedMilli === null) {
    return 'uncounted';
  }
  if (countedMilli === expectedMilli) {
    return 'exact';
  }
  return countedMilli < expectedMilli ? 'short' : 'over';
}

/** Contado menos esperado. Negativo es faltante y positivo es sobrante. Null si no se contó. */
export function lineDifference(line: ProductCountLine): number | null {
  return line.countedMilli === null ? null : line.countedMilli - line.expectedMilli;
}

export type CountedInput =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'value'; milli: number };

/** Lee lo escrito en el campo de conteo. Vacío significa que el producto no se contó. */
export function parseCounted(text: string): CountedInput {
  const trimmed = text.trim();
  if (trimmed === '') {
    return { kind: 'empty' };
  }
  const milli = parseQuantityInput(trimmed);
  return milli === null ? { kind: 'invalid' } : { kind: 'value', milli };
}

/** Texto del campo después de tocar − o +. Desde vacío se empieza en cero y nunca baja de cero. */
export function stepCountText(text: string, deltaMilli: number): string {
  const parsed = parseCounted(text);
  const base = parsed.kind === 'value' ? parsed.milli : 0;
  return quantityToInput(Math.max(0, base + deltaMilli));
}

/** Convierte los productos y lo escrito en cada campo en las líneas que se guardan. */
export function buildCountLines(
  candidates: readonly CountCandidate[],
  texts: Readonly<Record<string, string>>,
): ProductCountLine[] {
  return candidates.map((candidate) => {
    const parsed = parseCounted(texts[candidate.productId] ?? '');
    return {
      productId: candidate.productId,
      productName: candidate.name,
      baseUnit: candidate.baseUnit,
      startMilli: candidate.startMilli,
      soldMilli: candidate.soldMilli,
      otherMilli: candidate.otherMilli,
      expectedMilli: candidate.expectedMilli,
      countedMilli: parsed.kind === 'value' ? parsed.milli : null,
    };
  });
}

/** Lo contrario de `buildCountLines`: rellena los campos con un conteo ya hecho. */
export function textsFromLines(lines: readonly ProductCountLine[]): Record<string, string> {
  const texts: Record<string, string> = {};
  for (const line of lines) {
    if (line.countedMilli !== null) {
      texts[line.productId] = quantityToInput(line.countedMilli);
    }
  }
  return texts;
}

export type CountSummary = {
  total: number;
  /** Productos que se contaron, cuadren o no. */
  counted: number;
  exact: number;
  short: number;
  over: number;
  uncounted: number;
};

export function summarizeCount(lines: readonly ProductCountLine[]): CountSummary {
  const summary: CountSummary = { total: lines.length, counted: 0, exact: 0, short: 0, over: 0, uncounted: 0 };
  for (const line of lines) {
    const status = countStatus(line.expectedMilli, line.countedMilli);
    summary[status] += 1;
  }
  summary.counted = summary.total - summary.uncounted;
  return summary;
}

const STATUS_ORDER: Record<CountStatus, number> = { short: 0, over: 1, uncounted: 2, exact: 3 };

/** Primero los que faltan, luego los que sobran, los sin contar y por último los que cuadran. */
export function sortCountLines(lines: readonly ProductCountLine[]): ProductCountLine[] {
  return [...lines].sort((a, b) => {
    const byStatus =
      STATUS_ORDER[countStatus(a.expectedMilli, a.countedMilli)] -
      STATUS_ORDER[countStatus(b.expectedMilli, b.countedMilli)];
    return byStatus !== 0 ? byStatus : a.productName.localeCompare(b.productName, 'es');
  });
}