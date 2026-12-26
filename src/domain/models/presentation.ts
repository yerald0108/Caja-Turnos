export type Presentation = {
  id: string;
  productId: string;
  /** Nombre de venta: "Onza", "Libra", "Suelto", "Cajetilla". */
  name: string;
  /** Cuántas unidades base contiene, en milésimas. Libra de aceite = 16000. */
  baseQuantityMilli: number;
  /** Precio de venta en CUP enteros. */
  price: number;
  sortOrder: number;
  isActive: boolean;
};