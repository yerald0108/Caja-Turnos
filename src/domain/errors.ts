export type AppErrorCode =
  | 'DUPLICATE_PRODUCT_NAME'
  | 'PRODUCT_NOT_FOUND'
  | 'SHIFT_ALREADY_OPEN'
  | 'SHIFT_NOT_OPEN'
  | 'EMPTY_SALE'
  | 'INVALID_QUANTITY'
  | 'ITEM_UNAVAILABLE'
  | 'INSUFFICIENT_STOCK'
  | 'INVALID_PAYMENT'
  | 'SALE_NOT_FOUND'
  | 'SALE_ALREADY_VOIDED';

export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

/** Comprueba el código del error sin depender de `instanceof`. */
export function hasErrorCode(error: unknown, code: AppErrorCode): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === code
  );
}