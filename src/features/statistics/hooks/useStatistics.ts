import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import type { Statistics } from '@/domain/statistics';
import { loadStatistics } from '@/services/statistics.service';

/** Estadísticas del periodo elegido. Se recargan cada vez que la pantalla vuelve a estar visible. */
export function useStatistics(days: number) {
  const [result, setResult] = useState<{ days: number; stats: Statistics } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadStatistics(days)
        .then((stats) => {
          if (!cancelled) {
            setResult({ days, stats });
            setError(null);
          }
        })
        .catch((e: unknown) => {
          if (!cancelled) {
            setError(e instanceof Error ? e.message : String(e));
          }
        });
      return () => {
        cancelled = true;
      };
    }, [days]),
  );

  return {
    stats: result?.stats ?? null,
    /** Verdadero mientras se calcula un periodo nuevo y aún se ve el anterior. */
    loading: result === null || result.days !== days,
    error,
  };
}