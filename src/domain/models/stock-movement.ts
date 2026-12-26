import type { StockMovementType } from '@/constants/stock-reasons';

export type StockMovement = {
  id: string;
  productId: string;
  type: StockMovementType;
  /** Positivo entra, negativo sale. En milésimas de unidad base. */
  quantityMilli: number;
  /** Costo por unidad base en ese momento, en milésimas de CUP. */
  costPerBaseMilli: number;
  reason: string | null;
  note: string | null;
  saleId: string | null;
  shiftId: string | null;
  createdAt: number;
};