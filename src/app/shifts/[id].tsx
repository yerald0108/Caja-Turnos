import { useLocalSearchParams, useRouter } from 'expo-router';
import { Clock, TriangleAlert } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ShiftDetailView } from '@/features/shift/components/ShiftDetailView';
import { useShiftDetail } from '@/features/shift/hooks/useShiftDetail';
import { formatDayLabel, formatTime, nowMs } from '@/lib/date';
import { colors, spacing } from '@/theme';

export default function ShiftDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useShiftDetail(params.id ?? '');

  const ready = state.status === 'ready' ? state.detail : null;
  const shift = ready?.shift ?? null;

  const title = shift ? formatDayLabel(shift.openedAt, nowMs()) : 'Turno';
  const eyebrow = shift
    ? shift.closedAt !== null
      ? `${formatTime(shift.openedAt)} - ${formatTime(shift.closedAt)}`
      : `Desde ${formatTime(shift.openedAt)}`
    : undefined;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader eyebrow={eyebrow} title={title} onBack={() => router.back()} />

      {state.status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : state.status === 'not-found' ? (
        <EmptyState
          icon={Clock}
          title="Turno no encontrado"
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      ) : state.status === 'error' ? (
        <EmptyState
          icon={TriangleAlert}
          title="No se pudo cargar el turno"
          description={state.message}
          actionLabel="Reintentar"
          onAction={() => {
            void reload();
          }}
        />
      ) : (
        <ShiftDetailView detail={state.detail} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});