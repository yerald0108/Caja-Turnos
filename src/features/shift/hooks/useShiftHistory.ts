import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadShiftHistory, type ShiftHistoryEntry } from '@/services/shift.service';

export type ShiftHistoryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; entries: ShiftHistoryEntry[] };

/** Turnos cerrados. Se recargan cada vez que la pantalla vuelve a estar visible. */
export function useShiftHistory() {
  const [state, setState] = useState<ShiftHistoryState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      setState({ status: 'ready', entries: await loadShiftHistory() });
    } catch (e: unknown) {
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { state, reload };
}