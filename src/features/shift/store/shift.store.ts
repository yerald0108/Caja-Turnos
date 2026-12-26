import { create } from 'zustand';
import type { Shift } from '@/domain/models/shift';
import { getCurrentShift } from '@/services/shift.service';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

type ShiftStore = {
  status: LoadStatus;
  /** Turno abierto actual, o null si no hay ninguno. */
  shift: Shift | null;
  error: string | null;
  load: () => Promise<void>;
  /** Carga el turno la primera vez; las demás veces no hace nada. */
  ensureLoaded: () => void;
  setShift: (shift: Shift | null) => void;
};

export const useShiftStore = create<ShiftStore>()((set, get) => ({
  status: 'idle',
  shift: null,
  error: null,

  load: async () => {
    if (get().status === 'idle') {
      set({ status: 'loading' });
    }
    try {
      const shift = await getCurrentShift();
      set({ shift, status: 'ready', error: null });
    } catch (e: unknown) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) });
    }
  },

  ensureLoaded: () => {
    if (get().status === 'idle') {
      void get().load();
    }
  },

  setShift: (shift) => set({ shift, status: 'ready', error: null }),
}));