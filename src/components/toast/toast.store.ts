import { create } from 'zustand';
import type { ToastKind } from '@/lib/toast-duration';

export type ToastData = {
  id: number;
  kind: ToastKind;
  title: string;
  message: string | null;
};

type ToastStore = {
  /** El aviso que se está mostrando ahora. */
  current: ToastData | null;
  show: (kind: ToastKind, title: string, message?: string) => void;
  dismiss: (id: number) => void;
};

let nextId = 1;

export const useToastStore = create<ToastStore>()((set) => ({
  current: null,

  show: (kind, title, message) => {
    const id = nextId;
    nextId += 1;
    set({ current: { id, kind, title, message: message ?? null } });
  },

  dismiss: (id) =>
    set((state) => (state.current?.id === id ? { current: null } : state)),
}));