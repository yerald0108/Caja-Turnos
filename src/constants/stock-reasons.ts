export const STOCK_MOVEMENT_TYPES = [
  'initial',
  'purchase',
  'manual_in',
  'manual_out',
  'sale',
  'sale_void',
  'waste',
  'adjustment',
] as const;

export type StockMovementType = (typeof STOCK_MOVEMENT_TYPES)[number];

export const STOCK_MOVEMENT_LABELS: Record<StockMovementType, string> = {
  initial: 'Stock inicial',
  purchase: 'Compra',
  manual_in: 'Entrada manual',
  manual_out: 'Salida manual',
  sale: 'Venta',
  sale_void: 'Venta anulada',
  waste: 'Merma',
  adjustment: 'Ajuste',
};

export const WASTE_REASONS = ['broken', 'expired', 'gift', 'other'] as const;

export type WasteReason = (typeof WASTE_REASONS)[number];

export const WASTE_REASON_LABELS: Record<WasteReason, string> = {
  broken: 'Roto',
  expired: 'Vencido',
  gift: 'Regalo',
  other: 'Otro',
};

/** Lo que el usuario puede registrar a mano en el inventario. */
export const INVENTORY_ACTIONS = ['in', 'out', 'waste'] as const;

export type InventoryAction = (typeof INVENTORY_ACTIONS)[number];

export const INVENTORY_ACTION_LABELS: Record<InventoryAction, string> = {
  in: 'Entrada',
  out: 'Salida',
  waste: 'Merma',
};