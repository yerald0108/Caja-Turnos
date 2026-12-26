import { create } from 'zustand';
import { DEFAULT_STOCK_POLICY, type StockPolicy } from '@/constants/stock-policy';
import { loadStockPolicy, saveStockPolicy } from '@/services/settings.service';

type SettingsStore = {
  stockPolicy: StockPolicy;
  /** Lee los ajustes de la base de datos. Nunca falla: si no puede, deja los valores por defecto. */
  load: () => Promise<void>;
  setStockPolicy: (policy: StockPolicy) => Promise<void>;
};

export const useSettingsStore = create<SettingsStore>()((set, get) => ({
  stockPolicy: DEFAULT_STOCK_POLICY,

  load: async () => {
    try {
      set({ stockPolicy: await loadStockPolicy() });
    } catch {
      // Se conservan los valores actuales.
    }
  },

  setStockPolicy: async (policy) => {
    const previous = get().stockPolicy;
    set({ stockPolicy: policy });
    try {
      await saveStockPolicy(policy);
    } catch (error: unknown) {
      set({ stockPolicy: previous });
      throw error;
    }
  },
}));