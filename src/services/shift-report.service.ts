import { getDb } from '@/db/client';
import type { ShiftStockEvent, TopProduct } from '@/domain/models/shift-report';
import { listTopProductsOfShift } from '@/repositories/sale.repository';
import { listShiftStockEvents } from '@/repositories/stock-movement.repository';

const TOP_PRODUCTS_LIMIT = 5;

export type ShiftReport = {
  topProducts: TopProduct[];
  stockEvents: ShiftStockEvent[];
};

export async function loadShiftReport(shiftId: string): Promise<ShiftReport> {
  const db = await getDb();
  const [topProducts, stockEvents] = await Promise.all([
    listTopProductsOfShift(db, shiftId, TOP_PRODUCTS_LIMIT),
    listShiftStockEvents(db, shiftId),
  ]);
  return { topProducts, stockEvents };
}