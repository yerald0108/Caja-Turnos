import type { RefObject } from 'react';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import type { CompletedSale } from '@/services/sale.service';
import { SaleDone } from './SaleDone';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  sale: CompletedSale | null;
  onDismiss: () => void;
};

/** Hoja corta que muestra la venta cobrada desde la barra de cobro rápido. */
export function SaleDoneSheet({ sheetRef, sale, onDismiss }: Props) {
  return (
    <AppSheet ref={sheetRef} onDismiss={onDismiss}>
      {sale ? <SaleDone sale={sale} onClose={() => sheetRef.current?.dismiss()} /> : null}
    </AppSheet>
  );
}