import { TriangleAlert } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Shift } from '@/domain/models/shift';
import { useShift } from '@/features/shift/hooks/useShift';
import { colors } from '@/theme';
import { NoShiftState } from './NoShiftState';

type Props = {
  /** Se ejecuta solo cuando hay un turno abierto. */
  children: (shift: Shift) => ReactNode;
};

/** Muestra la carga, el error o la invitación a abrir turno, y deja pasar solo si hay turno abierto. */
export function ShiftGate({ children }: Props) {
  const { status, shift, error, reload } = useShift();

  if (status === 'idle' || status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <EmptyState
        icon={TriangleAlert}
        title="No se pudo cargar el turno"
        description={error ?? undefined}
        actionLabel="Reintentar"
        onAction={() => {
          void reload();
        }}
      />
    );
  }

  if (!shift) {
    return <NoShiftState />;
  }

  return <>{children(shift)}</>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});