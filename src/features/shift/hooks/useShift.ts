import { useEffect } from 'react';
import { useShiftStore } from '@/features/shift/store/shift.store';

/** Estado del turno actual. Lo carga automáticamente la primera vez que se usa. */
export function useShift() {
  const status = useShiftStore((state) => state.status);
  const shift = useShiftStore((state) => state.shift);
  const error = useShiftStore((state) => state.error);
  const load = useShiftStore((state) => state.load);
  const ensureLoaded = useShiftStore((state) => state.ensureLoaded);

  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  return { status, shift, error, reload: load };
}