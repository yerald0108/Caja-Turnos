import { useEffect, useState } from 'react';
import { emptyCounts } from '@/domain/cash-count';
import { reconcile, type Reconciliation } from '@/domain/cash-reconciliation';
import type { ProductCountLine } from '@/domain/models/product-count';
import {
  expectedAtClose,
  parseExtraWithdrawal,
  parseForeignCash,
  parseOpeningCash,
  parseReceivedTransfers,
} from '@/domain/shift-close';
import type { ShiftSummary } from '@/domain/shift-summary';
import { useCashCount } from '@/features/shift/hooks/useCashCount';
import { loadCloseDefaults, type CloseShiftInput } from '@/services/shift.service';

/** Estado y cálculos de la hoja "Cerrar turno". */
export function useCloseForm(summary: ShiftSummary) {
  const cash = useCashCount();
  const [openingText, setOpeningText] = useState(() => String(summary.openingCash));
  const [extraText, setExtraText] = useState('');
  const [usdText, setUsdText] = useState('');
  const [usdRateText, setUsdRateText] = useState('');
  const [eurText, setEurText] = useState('');
  const [eurRateText, setEurRateText] = useState('');
  const [transfersText, setTransfersText] = useState('');
  const [productCount, setProductCount] = useState<readonly ProductCountLine[] | null>(null);
  /** Cambia al limpiar, para que el conteo de productos en curso también se reinicie. */
  const [clearVersion, setClearVersion] = useState(0);

  // La tasa se rellena con la del último cierre, salvo que ya la hayas escrito.
  useEffect(() => {
    let cancelled = false;
    loadCloseDefaults()
      .then((defaults) => {
        if (cancelled) {
          return;
        }
        setUsdRateText((current) =>
          current === '' && defaults.usdRate > 0 ? String(defaults.usdRate) : current,
        );
        setEurRateText((current) =>
          current === '' && defaults.eurRate > 0 ? String(defaults.eurRate) : current,
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const opening = parseOpeningCash(openingText);
  const openingCash = opening.ok ? opening.amount : summary.openingCash;

  const usd = parseForeignCash(usdText, usdRateText);
  const eur = parseForeignCash(eurText, eurRateText);
  const foreignCup = (usd.ok ? usd.value.cupValue : 0) + (eur.ok ? eur.value.cupValue : 0);

  const baseExpected = expectedAtClose({
    openingCash,
    cashSales: summary.cashSales,
    cashIn: summary.cashIn,
    cashOut: summary.cashOut,
    extraWithdrawal: 0,
    foreignCup,
  });

  const extra = parseExtraWithdrawal(extraText, Math.max(0, baseExpected));
  const extraAmount = extra.ok ? extra.amount : 0;
  const expected = baseExpected - extraAmount;
  const negativeExpected = expected < 0;

  const transfers = parseReceivedTransfers(transfersText);
  const transfersCheck: Reconciliation | null =
    transfers.ok && transfers.amount !== null
      ? reconcile(summary.transferSales, transfers.amount)
      : null;

  const result = reconcile(expected, cash.total);

  const hasInput =
    cash.bills > 0 ||
    productCount !== null ||
    [extraText, usdText, eurText, transfersText].some((text) => text.trim() !== '');

  const closeInput: CloseShiftInput | null =
    opening.ok && extra.ok && usd.ok && eur.ok && transfers.ok && !negativeExpected
      ? {
          counts: cash.counts,
          openingCash: opening.amount,
          extraWithdrawal: extra.amount,
          usd: { amount: usd.value.amount, rate: usd.value.rate },
          eur: { amount: eur.value.amount, rate: eur.value.rate },
          countedTransfers: transfers.amount,
          productCount,
        }
      : null;

  /** Borra los campos del cierre. No toca el fondo inicial ni las tasas de cambio. */
  const clear = () => {
    cash.replace(emptyCounts());
    setExtraText('');
    setUsdText('');
    setEurText('');
    setTransfersText('');
    setProductCount(null);
    setClearVersion((version) => version + 1);
  };

  return {
    cash,
    texts: {
      opening: openingText,
      extra: extraText,
      usd: usdText,
      usdRate: usdRateText,
      eur: eurText,
      eurRate: eurRateText,
      transfers: transfersText,
    },
    setters: {
      opening: setOpeningText,
      extra: setExtraText,
      usd: setUsdText,
      usdRate: setUsdRateText,
      eur: setEurText,
      eurRate: setEurRateText,
      transfers: setTransfersText,
    },
    opening,
    extra,
    usd,
    eur,
    transfers,
    transfersCheck,
    foreignCup,
    expected,
    negativeExpected,
    result,
    hasInput,
    closeInput,
    productCount,
    setProductCount,
    clearVersion,
    clear,
  };
}