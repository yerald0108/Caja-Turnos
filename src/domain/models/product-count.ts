export type ProductCountKind = 'opening' | 'closing';

/** Un producto dentro de un conteo, con lo que decía el inventario y lo que se contó. */
export type ProductCountLine = {
  productId: string;
  productName: string;
  baseUnit: string;
  /** Lo que había al empezar el turno, en milésimas de unidad base. */
  startMilli: number;
  /** Lo que se vendió durante el turno. */
  soldMilli: number;
  /** Entradas, salidas y mermas durante el turno (puede ser negativo). */
  otherMilli: number;
  /** Lo que debería haber según el inventario. */
  expectedMilli: number;
  /** Lo que se contó. Null si ese producto quedó sin contar. */
  countedMilli: number | null;
};

export type ProductCount = {
  id: string;
  shiftId: string;
  kind: ProductCountKind;
  createdAt: number;
  lines: ProductCountLine[];
};

export type ShiftProductCounts = {
  opening: ProductCount | null;
  closing: ProductCount | null;
};