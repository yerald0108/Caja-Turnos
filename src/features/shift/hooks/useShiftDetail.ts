import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { loadShiftDetail, type ShiftDetail } from '@/services/shift.service';

export type ShiftDetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; detail: ShiftDetail };

/** Detalle de un turno. Se recarga cada vez que la pantalla vuelve a estar visible. */
export function useShiftDetail(shiftId: string) {
  const [state, setState] = useState<ShiftDetailState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      const detail = await loadShiftDetail(shiftId);
      setState(detail ? { status: 'ready', detail } : { status: 'not-found' });
    } catch (e: unknown) {
      setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  }, [shiftId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { state, reload };
}