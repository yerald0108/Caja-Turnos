import { create } from 'zustand';

type ClosedShiftStore = {
  /** Turno recién cerrado cuyo resumen hay que mostrar. */
  shiftId: string | null;
  show: (shiftId: string) => void;
  clear: () => void;
};

export const useClosedShiftStore = create<ClosedShiftStore>()((set) => ({
  shiftId: null,
  show: (shiftId) => set({ shiftId }),
  clear: () => set({ shiftId: null }),
}));