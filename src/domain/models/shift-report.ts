import type { StockMovementType } from '../../constants/stock-reasons';

/** Un producto con lo que se vendió de él durante un turno. */
export type TopProduct = {
  productId: string;
  productName: string;
  baseUnit: string;
  /** Total vendido en unidad base, en milésimas. */
  baseQuantityMilli: number;
  /** Dinero cobrado por este producto, en CUP enteros. */
  total: number;
};

/** Un movimiento de inventario registrado durante un turno, con los datos del producto. */
export type ShiftStockEvent = {
  id: string;
  productId: string;
  productName: string;
  baseUnit: string;
  type: StockMovementType;
  /** Positivo entra, negativo sale. En milésimas de unidad base. */
  quantityMilli: number;
  /** Costo por unidad base en ese momento, en milésimas de CUP. */
  costPerBaseMilli: number;
  reason: string | null;
  note: string | null;
  createdAt: number;
};