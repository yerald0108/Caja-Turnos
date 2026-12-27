import type { Presentation } from './presentation';

export type Product = {
  id: string;
  name: string;
  category: string | null;
  /** Unidad en la que se controla el inventario, en plural: "onzas", "unidades". */
  baseUnit: string;
  /** Costo por unidad base, en milésimas de CUP. */
  costPerBaseMilli: number;
  /** Stock mínimo en milésimas de unidad base. 0 significa que no hay mínimo. */
  minStockMilli: number;
  /** Foto del producto como "data URI", o null si no tiene. */
  photoUri: string | null;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
};

export type ProductWithStock = Product & {
  /** Stock en milésimas de unidad base. */
  stockMilli: number;
};

export type ProductWithPresentations = ProductWithStock & {
  presentations: Presentation[];
};

export type PresentationDraft = {
  /** Id de la presentación existente, o null si es nueva. */
  id: string | null;
  name: string;
  baseQuantityMilli: number;
  price: number;
};

export type ProductDraft = {
  name: string;
  category: string | null;
  baseUnit: string;
  costPerBaseMilli: number;
  minStockMilli: number;
  photoUri: string | null;
  /** Solo se usa al crear el producto. */
  initialStockMilli: number;
  presentations: PresentationDraft[];
};