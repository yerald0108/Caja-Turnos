import { useEffect, useState } from 'react';
import { nowMs } from '@/lib/date';

/** Hora actual que se refresca cada cierto tiempo. Sirve para mostrar tiempos transcurridos. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => nowMs());

  useEffect(() => {
    const id = setInterval(() => setNow(nowMs()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}