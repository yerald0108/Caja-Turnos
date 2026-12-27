export const CARD_DIGITS = 16;
export const PHONE_DIGITS = 8;

export function digitsOnly(text: string): string {
  return text.replace(/\D/g, '');
}

/** Deja solo los dígitos (máximo 16) y los agrupa de 4 en 4: "9224 9598 7384 3948". */
export function formatCardInput(text: string): string {
  return digitsOnly(text).slice(0, CARD_DIGITS).replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** Deja solo los dígitos, máximo 8. */
export function formatPhoneInput(text: string): string {
  return digitsOnly(text).slice(0, PHONE_DIGITS);
}

/** La tarjeta es válida si está vacía o tiene exactamente 16 dígitos. */
export function isValidCard(text: string): boolean {
  const length = digitsOnly(text).length;
  return length === 0 || length === CARD_DIGITS;
}

/** El móvil es válido si está vacío o tiene exactamente 8 dígitos. */
export function isValidPhone(text: string): boolean {
  const length = digitsOnly(text).length;
  return length === 0 || length === PHONE_DIGITS;
}

/**
 * Texto que se copia con el botón "Copiar datos":
 *
 *   9224 9598 7384 3948
 *   Confirmar al teléfono: 50095329
 *
 * Solo incluye lo que está configurado. Devuelve null si no hay nada que copiar.
 */
export function buildCopyText(card: string, phone: string): string | null {
  const lines: string[] = [];

  const cardDigits = digitsOnly(card);
  if (cardDigits.length > 0) {
    lines.push(formatCardInput(cardDigits));
  }

  const phoneDigits = digitsOnly(phone);
  if (phoneDigits.length > 0) {
    lines.push(`Confirmar al teléfono: ${phoneDigits}`);
  }

  return lines.length > 0 ? lines.join('\n') : null;
}