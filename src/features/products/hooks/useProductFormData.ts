import { useEffect, useState } from 'react';
import { loadCategories, loadProductDetail } from '@/services/product.service';
import {
  emptyFormValues,
  toFormValues,
  type ProductFormValues,
} from '@/features/products/schemas/product.schema';

export type ProductFormData =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'not-found' }
  | {
      status: 'ready';
      values: ProductFormValues;
      categories: string[];
      /** Stock actual al editar; null al crear. */
      stockMilli: number | null;
      baseUnit: string | null;
    };

/** Carga lo necesario para el formulario. `productId` es null al crear un producto. */
export function useProductFormData(productId: string | null): ProductFormData {
  const [data, setData] = useState<ProductFormData>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [product, categories] = await Promise.all([
          productId ? loadProductDetail(productId) : Promise.resolve(null),
          loadCategories(),
        ]);
        if (cancelled) {
          return;
        }
        if (productId && !product) {
          setData({ status: 'not-found' });
          return;
        }
        setData({
          status: 'ready',
          values: product ? toFormValues(product) : emptyFormValues(),
          categories,
          stockMilli: product ? product.stockMilli : null,
          baseUnit: product ? product.baseUnit : null,
        });
      } catch (e: unknown) {
        if (!cancelled) {
          setData({ status: 'error', message: e instanceof Error ? e.message : String(e) });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  return data;
}