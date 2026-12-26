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
};

export type CashCountKind = 'opening' | 'closing';

export type ShiftCashCount = {
  shiftId: string;
  kind: CashCountKind;
  denomination: number;
  quantity: number;
};