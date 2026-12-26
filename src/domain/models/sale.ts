import type { PaymentMethod } from '@/constants/payment-methods';

export type SaleStatus = 'completed' | 'voided';

export type Sale = {
  id: string;
  shiftId: string;
  /** Número visible dentro del turno: Venta #12. */
  number: number;
  status: SaleStatus;
  paymentMethod: PaymentMethod;
  /** Lo que pagó el cliente, en CUP enteros. */
  total: number;
  /** Costo de lo vendido, copiado al momento de la venta, en milésimas de CUP. */
  totalCostMilli: number;
  cashReceived: number | null;
  changeGiven: number | null;
  createdAt: number;
  voidedAt: number | null;
  voidReason: string | null;
  /** Si esta venta corrige a otra, id de la venta original. */
  replacesSaleId: string | null;
};

export type SaleItem = {
  id: string;
  saleId: string;
  productId: string;
  presentationId: string;
  productName: string;
  presentationName: string;
  /** Cantidad vendida en la presentación, en milésimas. 1.5 libras = 1500. */
  quantityMilli: number;
  /** Cantidad descontada del inventario, en milésimas de unidad base. */
  baseQuantityMilli: number;
  unitPrice: number;
  /** Costo por unidad base vigente al vender, en milésimas de CUP. */
  costPerBaseMilli: number;
  lineTotal: number;
  /** Costo de la línea, en milésimas de CUP. */
  lineCostMilli: number;
};