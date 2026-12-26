import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadShiftReport, type ShiftReport } from '@/services/shift-report.service';

/** Productos más vendidos y movimientos de inventario de un turno. Se recarga al volver a la pantalla. */
export function useShiftReport(shiftId: string) {
  const [report, setReport] = useState<ShiftReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setReport(await loadShiftReport(shiftId));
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

  return { report, error, reload };
}