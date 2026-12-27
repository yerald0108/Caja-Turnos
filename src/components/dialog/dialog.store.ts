import { create } from 'zustand';

export type DialogTone = 'default' | 'danger' | 'warning';

export type DialogRequest = {
  id: number;
  tone: DialogTone;
  title: string;
  message: string | null;
  confirmLabel: string;
  /** Si es null, el diálogo tiene un solo botón. */
  cancelLabel: string | null;
  resolve: (confirmed: boolean) => void;
};

type DialogStore = {
  /** El diálogo que se muestra ahora. */
  current: DialogRequest | null;
  /** Los que esperan su turno. */
  queue: DialogRequest[];
  enqueue: (request: DialogRequest) => void;
  /** Cierra el diálogo actual con la respuesta del usuario y pasa al siguiente. */
  answer: (id: number, confirmed: boolean) => void;
};

export const useDialogStore = create<DialogStore>()((set, get) => ({
  current: null,
  queue: [],

  enqueue: (request) =>
    set((state) =>
      state.current === null
        ? { current: request }
        : { queue: [...state.queue, request] },
    ),

  answer: (id, confirmed) => {
    const { current, queue } = get();
    if (!current || current.id !== id) {
      return;
    }
    const [next, ...rest] = queue;
    set({ current: next ?? null, queue: rest });
    current.resolve(confirmed);
  },
}));