import type {
  CashMovementCategory,
  CashMovementDirection,
} from '@/domain/models/cash-movement';

export const DIRECTION_LABELS: Record<CashMovementDirection, string> = {
  out: 'Salida',
  in: 'Entrada',
};

export const CATEGORIES_BY_DIRECTION: Record<
  CashMovementDirection,
  readonly CashMovementCategory[]
> = {
  out: ['supplier', 'withdrawal', 'expense', 'other'],
  in: ['change', 'other'],
};

export const DEFAULT_CATEGORY: Record<CashMovementDirection, CashMovementCategory> = {
  out: 'supplier',
  in: 'change',
};