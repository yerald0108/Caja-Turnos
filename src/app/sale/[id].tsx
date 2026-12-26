import { useLocalSearchParams, useRouter } from 'expo-router';
import { Receipt, TriangleAlert } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { SaleDetailView } from '@/features/sales/components/SaleDetailView';
import { useSaleDetail } from '@/features/sales/hooks/useSaleDetail';
import { formatDateTime } from '@/lib/date';
import { colors, spacing } from '@/theme';

export default function SaleScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useSaleDetail(params.id ?? '');

  const ready = state.status === 'ready' ? state.detail : null;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        eyebrow={ready ? formatDateTime(ready.sale.createdAt) : undefined}
        title={ready ? `Venta #${ready.sale.number}` : 'Venta'}
        onBack={() => router.back()}
      />

      {state.status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : state.status === 'not-found' ? (
        <EmptyState
          icon={Receipt}
          title="Venta no encontrada"
          actionLabel="Volver"
          onAction={() => router.back()}
        />
      ) : state.status === 'error' ? (
        <EmptyState
          icon={TriangleAlert}
          title="No se pudo cargar la venta"
          description={state.message}
          actionLabel="Reintentar"
          onAction={() => {
            void reload();
          }}
        />
      ) : (
        <SaleDetailView
          detail={state.detail}
          onChanged={() => {
            void reload();
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
});