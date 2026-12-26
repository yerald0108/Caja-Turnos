export const CASH_MOVEMENT_DIRECTIONS = ['in', 'out'] as const;
export type CashMovementDirection = (typeof CASH_MOVEMENT_DIRECTIONS)[number];

export const CASH_MOVEMENT_CATEGORIES = [
  'supplier',
  'withdrawal',
  'change',
  'expense',
  'other',
] as const;
export type CashMovementCategory = (typeof CASH_MOVEMENT_CATEGORIES)[number];

export const CASH_MOVEMENT_CATEGORY_LABELS: Record<CashMovementCategory, string> = {
  supplier: 'Pago a proveedor',
  withdrawal: 'Retiro',
  change: 'Cambio',
  expense: 'Gasto',
  other: 'Otro',
};

export type CashMovement = {
  id: string;
  shiftId: string;
  direction: CashMovementDirection;
  category: CashMovementCategory;
  /** Monto en CUP enteros, siempre positivo. La dirección indica si entra o sale. */
  amount: number;
  note: string | null;
  createdAt: number;
};