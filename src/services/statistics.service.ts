import { getDb } from '@/db/client';
import { buildStatistics, periodRange, type Statistics } from '@/domain/statistics';
import { nowMs } from '@/lib/date';
import { listActiveProducts } from '@/repositories/product.repository';
import {
  listCompletedSalesBetween,
  listSaleItemsBetween,
  listWastesBetween,
} from '@/repositories/statistics.repository';

/** Estadísticas de los últimos `days` días, con la comparación contra los `days` anteriores. */
export async function loadStatistics(days: number): Promise<Statistics> {
  const db = await getDb();
  const now = nowMs();
  const range = periodRange(now, days);

  const [sales, items, wastes, products] = await Promise.all([
    listCompletedSalesBetween(db, range.previousStart, range.end),
    listSaleItemsBetween(db, range.start, range.end),
    listWastesBetween(db, range.previousStart, range.end),
    listActiveProducts(db),
  ]);

  return buildStatistics({
    now,
    days,
    sales,
    items,
    wastes,
    products: products.map((product) => ({
      id: product.id,
      name: product.name,
      stockMilli: product.stockMilli,
      baseUnit: product.baseUnit,
    })),
  });
}