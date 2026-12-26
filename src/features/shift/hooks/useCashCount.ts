import { useCallback, useState } from 'react';
import type { Denomination } from '@/constants/denominations';
import {
  adjustCount,
  emptyCounts,
  setCount,
  totalBills,
  totalOfCounts,
  type CashCounts,
} from '@/domain/cash-count';

/** Estado del contador de billetes. El total se recalcula en cada cambio. */
export function useCashCount() {
  const [counts, setCounts] = useState<CashCounts>(emptyCounts);

  const setQuantity = useCallback((denomination: Denomination, quantity: number) => {
    setCounts((current) => setCount(current, denomination, quantity));
  }, []);

  const adjust = useCallback((denomination: Denomination, delta: number) => {
    setCounts((current) => adjustCount(current, denomination, delta));
  }, []);

  const replace = useCallback((next: CashCounts) => {
    setCounts(next);
  }, []);

  return {
    counts,
    total: totalOfCounts(counts),
    bills: totalBills(counts),
    setQuantity,
    adjust,
    replace,
  };
}