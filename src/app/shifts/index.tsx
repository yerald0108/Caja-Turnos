import { useRouter } from 'expo-router';
import { Clock, TriangleAlert } from 'lucide-react-native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ShiftHistoryItem } from '@/features/shift/components/ShiftHistoryItem';
import { useShiftHistory } from '@/features/shift/hooks/useShiftHistory';
import { nowMs } from '@/lib/date';
import { colors, spacing } from '@/theme';

export default function ShiftsScreen() {
  const router = useRouter();
  const { state, reload } = useShiftHistory();

  if (state.status !== 'ready') {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="Historial" onBack={() => router.back()} />
        {state.status === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <EmptyState
            icon={TriangleAlert}
            title="No se pudo cargar el historial"
            description={state.message}
            actionLabel="Reintentar"
            onAction={() => {
              void reload();
            }}
          />
        )}
      </Screen>
    );
  }

  const { entries } = state;
  const now = nowMs();
  const count = entries.length;

  return (
    <Screen edges={['top', 'bottom']}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.shift.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <ScreenHeader
            eyebrow={count === 0 ? undefined : `${count} ${count === 1 ? 'turno cerrado' : 'turnos cerrados'}`}
            title="Historial"
            onBack={() => router.back()}
          />
        }
        renderItem={({ item }) => (
          <ShiftHistoryItem
            entry={item}
            now={now}
            onPress={() => router.push(`/shifts/${item.shift.id}`)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={Clock}
            title="Aún no hay turnos cerrados"
            description="Cuando cierres un turno aparecerá aquí con sus ventas, ganancias y el resultado de la caja."
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { gap: spacing.md, paddingBottom: spacing.xxxl, flexGrow: 1 },
});