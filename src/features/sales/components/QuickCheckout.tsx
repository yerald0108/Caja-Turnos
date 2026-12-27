import { useEffect, useMemo, useRef, useState } from 'react';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { suggestCashAmounts } from '@/domain/change';
import type { ProductWithPresentations } from '@/domain/models/product';
import { findStockShortages } from '@/domain/sale-totals';
import { stockByProduct } from '@/features/sales/cart';
import { useCart } from '@/features/sales/hooks/useCart';
import { useChargeSale } from '@/features/sales/hooks/useChargeSale';
import { useCartStore } from '@/features/sales/store/cart.store';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import type { CompletedSale } from '@/services/sale.service';
import { spacing } from '@/theme';
import { QrSheet } from './QrSheet';
import { QuickCheckoutBar } from './QuickCheckoutBar';
import { SaleDoneSheet } from './SaleDoneSheet';

type Props = {
  shiftId: string;
  items: ProductWithPresentations[];
  onChanged: () => void;
  onOpenCart: () => void;
  onDiscard: () => void;
  /** Alto que ocupa la barra (0 si no se ve), para dejarle espacio al catálogo. */
  onHeightChange: (height: number) => void;
};

export function QuickCheckout({
  shiftId,
  items,
  onChanged,
  onOpenCart,
  onDiscard,
  onHeightChange,
}: Props) {
  const { lines, resolved } = useCart(items);
  const correction = useCartStore((state) => state.correction);
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);
  const { saving, charge } = useChargeSale({ shiftId, onChanged });

  const qrSheet = useRef<AppSheetHandle>(null);
  const doneSheet = useRef<AppSheetHandle>(null);
  const [done, setDone] = useState<CompletedSale | null>(null);
  /** Venta cobrada por transferencia, a la espera de que termine de cerrarse la hoja del QR. */
  const pendingDone = useRef<CompletedSale | null>(null);
  /** Monto que se muestra en la hoja del QR. Se guarda aparte porque la venta se vacía al cobrar. */
  const [transferAmount, setTransferAmount] = useState(0);

  const { totals } = resolved;
  const shortages = useMemo(
    () => findStockShortages(totals.lines, stockByProduct(items, correction)),
    [totals.lines, items, correction],
  );
  const blocked = stockPolicy === 'block' && shortages.length > 0;
  const cashAmounts = useMemo(() => suggestCashAmounts(totals.total, 2), [totals.total]);

  useEffect(() => {
    if (done) {
      doneSheet.current?.present();
    }
  }, [done]);

  const empty = lines.length === 0;
  useEffect(() => {
    if (empty) {
      onHeightChange(0);
    }
  }, [empty, onHeightChange]);

  const payCash = async (amount: number) => {
    const result = await charge('cash', amount);
    if (result) {
      setDone(result);
    }
  };

  const openTransfer = () => {
    setTransferAmount(totals.total);
    qrSheet.current?.present();
  };

  const confirmTransfer = async () => {
    const result = await charge('transfer', null);
    if (result) {
      pendingDone.current = result;
      qrSheet.current?.dismiss();
    }
  };

  return (
    <>
      {empty ? null : (
        <QuickCheckoutBar
          total={totals.total}
          productCount={lines.length}
          correctionNumber={correction?.number ?? null}
          cashAmounts={cashAmounts}
          blocked={blocked}
          saving={saving}
          onCash={(amount) => {
            void payCash(amount);
          }}
          onTransfer={openTransfer}
          onOpenCart={onOpenCart}
          onDiscard={onDiscard}
          onHeight={(height) => onHeightChange(height + spacing.sm)}
        />
      )}

      <QrSheet
        sheetRef={qrSheet}
        amount={transferAmount}
        confirmLabel="Confirmar transferencia"
        confirming={saving}
        onConfirm={() => {
          void confirmTransfer();
        }}
        onDismiss={() => {
          const result = pendingDone.current;
          if (result) {
            pendingDone.current = null;
            setDone(result);
          }
        }}
      />

      <SaleDoneSheet sheetRef={doneSheet} sale={done} onDismiss={() => setDone(null)} />
    </>
  );
}