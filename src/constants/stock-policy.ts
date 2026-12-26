export const STOCK_POLICIES = ['block', 'warn'] as const;

export type StockPolicy = (typeof STOCK_POLICIES)[number];

export const DEFAULT_STOCK_POLICY: StockPolicy = 'block';

export const STOCK_POLICY_LABELS: Record<StockPolicy, string> = {
  block: 'Bloquear la venta',
  warn: 'Solo avisar',
};

export const STOCK_POLICY_DESCRIPTIONS: Record<StockPolicy, string> = {
  block: 'No se puede cobrar una venta si no hay stock suficiente.',
  warn: 'Se avisa, pero la venta se puede cobrar y el stock queda en negativo.',
};

/** Lee el valor guardado. Cualquier valor desconocido o vacío se trata como "bloquear". */
export function parseStockPolicy(value: string | null): StockPolicy {
  return value === 'warn' ? 'warn' : DEFAULT_STOCK_POLICY;
}