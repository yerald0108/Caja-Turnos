export type ShiftStatus = 'open' | 'closed';

export type Shift = {
  id: string;
  status: ShiftStatus;
  openedAt: number;
  closedAt: number | null;
  openingCash: number;
  /** Efectivo con el que cerró el turno anterior, para detectar diferencias. */
  previousClosingCash: number | null;
  expectedCash: number | null;
  countedCash: number | null;
  /** Contado menos esperado: positivo es sobrante, negativo es faltante. */
  cashDifference: number | null;
  note: string | null;
  /** Dólares recogidos en el turno y la tasa de cambio con la que se contaron. */
  usdAmount: number;
  usdRate: number;
  eurAmount: number;
  eurRate: number;
  /** Transferencias recibidas según el usuario al cerrar. Null si no las anotó. */
  countedTransfers: number | null;
};

export type CashCountKind = 'opening' | 'closing';

export type ShiftCashCount = {
  shiftId: string;
  kind: CashCountKind;
  denomination: number;
  quantity: number;
};