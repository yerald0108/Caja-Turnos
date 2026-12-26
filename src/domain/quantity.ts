/** Las cantidades se guardan en milésimas: 1,5 libras = 1500. */
export const MILLI = 1000;

export function toMilli(value: number): number {
  return Math.round(value * MILLI);
}

export function fromMilli(milli: number): number {
  return milli / MILLI;
}

/**
 * Convierte texto del usuario ("1,5", "1.25", ",5") en milésimas.
 * Acepta coma o punto y hasta 3 decimales. Devuelve null si el texto no es válido.
 * Ojo: puede devolver 0; quien lo use debe exigir que sea mayor que cero.
 */
export function parseQuantityInput(text: string): number | null {
  const clean = text.trim().replace(/\s/g, '');
  const match = /^(\d*)[.,]?(\d{0,3})$/.exec(clean);
  if (!match) {
    return null;
  }
  const whole = match[1] ?? '';
  const fraction = match[2] ?? '';
  if (whole === '' && fraction === '') {
    return null;
  }
  const milli = Number(whole || '0') * MILLI + Number(fraction.padEnd(3, '0'));
  return Number.isSafeInteger(milli) ? milli : null;
}

/** 1500 -> "1,5"   16000 -> "16"   Para rellenar campos de texto editables. */
export function quantityToInput(milli: number): string {
  const sign = milli < 0 ? '-' : '';
  const abs = Math.abs(milli);
  const whole = Math.floor(abs / MILLI);
  const fraction = String(abs % MILLI)
    .padStart(3, '0')
    .replace(/0+$/, '');
  return `${sign}${whole}${fraction ? `,${fraction}` : ''}`;
}