/** Dinero: siempre enteros en CUP, sin centavos. */

export function assertInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${name} debe ser un entero (recibido: ${value})`);
  }
}

/** División entera redondeada al más cercano; la mitad se aleja del cero. */
export function divideRound(numerator: number, denominator: number): number {
  assertInteger(numerator, 'numerador');
  assertInteger(denominator, 'denominador');
  if (denominator <= 0) {
    throw new RangeError('El denominador debe ser mayor que cero');
  }
  const quotient = Math.round(Math.abs(numerator) / denominator);
  return numerator < 0 ? -quotient : quotient;
}

/** Milésimas de CUP a pesos enteros. Solo se usa para mostrar o para totales finales. */
export function milliToMoney(milli: number): number {
  return divideRound(milli, 1000);
}

export function sumMoney(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

/** Convierte lo que escribe el usuario ("1 250") en un entero. Devuelve null si no hay dígitos. */
export function parseMoneyInput(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

/** Verdadero si el texto es un monto entero válido ("1250" o "1 250"), sin decimales ni letras. */
export function isMoneyInput(text: string): boolean {
  return /^\s*\d[\d\s]*$/.test(text);
}