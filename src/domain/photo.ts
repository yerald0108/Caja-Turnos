export type ResizeTarget = { width: number } | { height: number };

/**
 * Cómo reducir una imagen para que su lado más largo no pase de `maxSide`.
 * Devuelve null si ya cabe y no hace falta tocarla. Nunca la agranda.
 */
export function fitWithin(width: number, height: number, maxSide: number): ResizeTarget | null {
  if (width <= 0 || height <= 0) {
    return null;
  }
  if (Math.max(width, height) <= maxSide) {
    return null;
  }
  return width >= height ? { width: maxSide } : { height: maxSide };
}