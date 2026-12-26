import { create } from 'zustand';
import type { PaymentMethod } from '@/constants/payment-methods';
import type {
  Correction,
  DraftLine,
  HeldSale,
  HeldSalePayload,
} from '@/domain/models/held-sale';
import { newId } from '@/lib/id';
import { deleteHeldSale, loadHeldSales, saveHeldSale } from '@/services/sale.service';

/** La venta que se está armando ahora. */
type CurrentSale = {
  lines: DraftLine[];
  paymentMethod: PaymentMethod;
  cashReceivedText: string;
  /** Si la venta en curso viene de una pausada, id de esa pausada. */
  activeHeldId: string | null;
  /** Si la venta en curso corrige a otra ya cobrada, datos de la original. */
  correction: Correction | null;
};

export type CorrectionStart = {
  saleId: string;
  number: number;
  lines: DraftLine[];
  creditByProduct: Record<string, number>;
};

type CartStore = CurrentSale & {
  /** Ventas pausadas guardadas en la base de datos. */
  held: HeldSale[];
  /** Pide abrir la hoja de la venta cuando la pantalla Vender vuelva a estar visible. */
  openCartRequested: boolean;

  loadHeld: () => Promise<void>;
  addLine: (presentationId: string, quantityMilli: number) => void;
  setQuantity: (presentationId: string, quantityMilli: number) => void;
  removeLines: (presentationIds: readonly string[]) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setCashReceivedText: (text: string) => void;
  pauseCurrent: () => Promise<void>;
  resumeHeld: (id: string) => Promise<void>;
  startCorrection: (draft: CorrectionStart) => Promise<void>;
  discardCurrent: () => Promise<void>;
  discardHeld: (id: string) => Promise<void>;
  /** Limpia la venta en curso después de cobrarla. */
  finishSale: () => void;
  /** Devuelve true una sola vez si había una petición pendiente de abrir la hoja. */
  consumeOpenCartRequest: () => boolean;
  /** Vacía la venta en curso y vuelve a leer las pausadas. Se usa después de importar un respaldo. */
  reset: () => Promise<void>;
};

const EMPTY_CURRENT: CurrentSale = {
  lines: [],
  paymentMethod: 'cash',
  cashReceivedText: '',
  activeHeldId: null,
  correction: null,
};

function toPayload(state: CurrentSale): HeldSalePayload {
  return {
    lines: state.lines,
    paymentMethod: state.paymentMethod,
    cashReceivedText: state.cashReceivedText,
    correction: state.correction,
  };
}

/** Guarda la venta en curso como pausada para no perderla. Si estaba vacía, borra su pausada. */
async function parkCurrent(state: CurrentSale): Promise<void> {
  if (state.lines.length > 0) {
    await saveHeldSale(state.activeHeldId ?? newId(), toPayload(state));
  } else if (state.activeHeldId !== null) {
    await deleteHeldSale(state.activeHeldId);
  }
}

export const useCartStore = create<CartStore>()((set, get) => ({
  ...EMPTY_CURRENT,
  held: [],
  openCartRequested: false,

  loadHeld: async () => {
    try {
      set({ held: await loadHeldSales() });
    } catch {
      // Si falla la lectura se conserva la lista que ya había.
    }
  },

  addLine: (presentationId, quantityMilli) =>
    set((state) => {
      const exists = state.lines.some((line) => line.presentationId === presentationId);
      return {
        lines: exists
          ? state.lines.map((line) =>
              line.presentationId === presentationId
                ? { ...line, quantityMilli: line.quantityMilli + quantityMilli }
                : line,
            )
          : [...state.lines, { presentationId, quantityMilli }],
      };
    }),

  setQuantity: (presentationId, quantityMilli) =>
    set((state) => ({
      lines:
        quantityMilli <= 0
          ? state.lines.filter((line) => line.presentationId !== presentationId)
          : state.lines.map((line) =>
              line.presentationId === presentationId ? { ...line, quantityMilli } : line,
            ),
    })),

  removeLines: (presentationIds) =>
    set((state) => ({
      lines: state.lines.filter((line) => !presentationIds.includes(line.presentationId)),
    })),

  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),

  setCashReceivedText: (cashReceivedText) => set({ cashReceivedText }),

  pauseCurrent: async () => {
    const state = get();
    if (state.lines.length === 0) {
      return;
    }
    await saveHeldSale(state.activeHeldId ?? newId(), toPayload(state));
    set(EMPTY_CURRENT);
    await get().loadHeld();
  },

  resumeHeld: async (id) => {
    const state = get();
    const target = state.held.find((sale) => sale.id === id);
    if (!target || id === state.activeHeldId) {
      return;
    }

    await parkCurrent(state);

    set({
      lines: target.lines,
      paymentMethod: target.paymentMethod,
      cashReceivedText: target.cashReceivedText,
      activeHeldId: id,
      correction: target.correction,
    });
    await get().loadHeld();
  },

  startCorrection: async (draft) => {
    await parkCurrent(get());

    set({
      lines: draft.lines,
      paymentMethod: 'cash',
      cashReceivedText: '',
      activeHeldId: null,
      correction: {
        saleId: draft.saleId,
        number: draft.number,
        creditByProduct: draft.creditByProduct,
      },
      openCartRequested: true,
    });
    await get().loadHeld();
  },

  discardCurrent: async () => {
    const { activeHeldId } = get();
    if (activeHeldId !== null) {
      await deleteHeldSale(activeHeldId);
    }
    set(EMPTY_CURRENT);
    await get().loadHeld();
  },

  discardHeld: async (id) => {
    await deleteHeldSale(id);
    await get().loadHeld();
  },

  finishSale: () => {
    set(EMPTY_CURRENT);
    void get().loadHeld();
  },

  consumeOpenCartRequest: () => {
    const requested = get().openCartRequested;
    if (requested) {
      set({ openCartRequested: false });
    }
    return requested;
  },

  reset: async () => {
    set({ ...EMPTY_CURRENT, openCartRequested: false });
    await get().loadHeld();
  },
}));