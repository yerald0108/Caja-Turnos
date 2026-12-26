import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadPreviousShift, type ShiftHistoryEntry } from '@/services/shift.service';

/**
 * Último turno cerrado, para comparar.
 * Devuelve `undefined` mientras carga y `null` si todavía no hay ningún turno cerrado.
 */
export function usePreviousShift(): ShiftHistoryEntry | null | undefined {
  const [previous, setPrevious] = useState<ShiftHistoryEntry | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadPreviousShift()
        .then((result) => {
          if (!cancelled) {
            setPrevious(result);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPrevious(null);
          }
        });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  return previous;
}