import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadShiftSnapshot, type ShiftSnapshot } from '@/services/shift.service';

/** Resumen y movimientos de un turno. Se recarga cada vez que la pantalla vuelve a estar visible. */
export function useShiftSummary(shiftId: string) {
  const [snapshot, setSnapshot] = useState<ShiftSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setSnapshot(await loadShiftSnapshot(shiftId));
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [shiftId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { snapshot, error, reload };
}