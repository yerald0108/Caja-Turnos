import type { ProductWithPresentations } from '@/domain/models/product';

export const BASE_UNIT_ID = 'base';

export type StockUnitOption = {
  id: string;
  label: string;
  /** Unidades base que contiene, en milésimas. La unidad base contiene 1000. */
  baseQuantityMilli: number;
};

/** Unidades en las que se puede registrar un movimiento: la unidad base y las presentaciones. */
export function unitOptionsFor(product: ProductWithPresentations): StockUnitOption[] {
  const options: StockUnitOption[] = [
    { id: BASE_UNIT_ID, label: product.baseUnit, baseQuantityMilli: 1000 },
  ];
  for (const presentation of product.presentations) {
    if (presentation.baseQuantityMilli !== 1000) {
      options.push({
        id: presentation.id,
        label: presentation.name,
        baseQuantityMilli: presentation.baseQuantityMilli,
      });
    }
  }
  return options;
}