import { create } from 'zustand';
import { DEFAULT_STOCK_POLICY, type StockPolicy } from '@/constants/stock-policy';
import { setHapticsEnabled } from '@/lib/haptics';
import {
  loadStockPolicy,
  loadVibrationEnabled,
  saveStockPolicy,
  saveVibrationEnabled,
} from '@/services/settings.service';

type SettingsStore = {
  stockPolicy: StockPolicy;
  vibrationEnabled: boolean;
  /** Lee los ajustes de la base de datos. Nunca falla: si no puede, deja los valores actuales. */
  load: () => Promise<void>;
  setStockPolicy: (policy: StockPolicy) => Promise<void>;
  setVibrationEnabled: (enabled: boolean) => Promise<void>;
};

export const useSettingsStore = create<SettingsStore>()((set, get) => ({
  stockPolicy: DEFAULT_STOCK_POLICY,
  vibrationEnabled: true,

  load: async () => {
    try {
      const [stockPolicy, vibrationEnabled] = await Promise.all([
        loadStockPolicy(),
        loadVibrationEnabled(),
      ]);
      setHapticsEnabled(vibrationEnabled);
      set({ stockPolicy, vibrationEnabled });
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

  setVibrationEnabled: async (enabled) => {
    const previous = get().vibrationEnabled;
    setHapticsEnabled(enabled);
    set({ vibrationEnabled: enabled });
    try {
      await saveVibrationEnabled(enabled);
    } catch (error: unknown) {
      setHapticsEnabled(previous);
      set({ vibrationEnabled: previous });
      throw error;
    }
  },
}));