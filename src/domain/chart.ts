const STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10] as const;

/** Un tope "redondo" para el eje de un gráfico: 7 pasa a 8, 120 a 150 y 1 250 a 1 500. */
export function niceCeiling(max: number): number {
  if (!Number.isFinite(max) || max <= 0) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const fraction = max / magnitude;
  const step = STEPS.find((candidate) => fraction <= candidate + 1e-9) ?? 10;
  return step * magnitude;
}