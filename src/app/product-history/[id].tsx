import { useLocalSearchParams, useRouter } from 'expo-router';
import { History, Package, TriangleAlert } from 'lucide-react-native';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { stockLevel } from '@/domain/inventory';
import { StockMovementRow } from '@/features/inventory/components/StockMovementRow';
import { useProductHistory } from '@/features/inventory/hooks/useProductHistory';
import { formatQuantity } from '@/lib/format';
import { colors, spacing } from '@/theme';

export default function ProductHistoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useProductHistory(params.id ?? '');

  if (state.status !== 'ready') {
    return (
      <Screen>
        <ScreenHeader eyebrow="Historial" title="Producto" onBack={() => router.back()} />
        {state.status === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : state.status === 'not-found' ? (
          <EmptyState
            icon={Package}
            title="Producto no encontrado"
            actionLabel="Volver"
            onAction={() => router.back()}
          />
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

  const { product, entries } = state.history;
  const level = stockLevel(product.stockMilli, product.minStockMilli);

  const header = (
    <View style={styles.header}>
      <ScreenHeader eyebrow="Historial" title={product.name} onBack={() => router.back()} />

      <Card style={styles.summary}>
        <AppText variant="label" tone="secondary">
          Stock actual
        </AppText>
        <AppText variant="display">{`${formatQuantity(product.stockMilli)} ${product.baseUnit}`}</AppText>
        {level === 'out' ? <Badge label="Sin stock" tone="danger" /> : null}
        {level === 'low' ? <Badge label="Poco stock" tone="warning" /> : null}
        <AppText variant="caption" tone="secondary">
          {`Costo: ${formatQuantity(product.costPerBaseMilli)} CUP por unidad base`}
        </AppText>
        {product.minStockMilli > 0 ? (
          <AppText variant="caption" tone="secondary">
            {`Stock mínimo: ${formatQuantity(product.minStockMilli)} ${product.baseUnit}`}
          </AppText>
        ) : null}
      </Card>

      <AppText variant="heading">Movimientos</AppText>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ItemSeparatorComponent={Divider}
        renderItem={({ item }) => <StockMovementRow entry={item} unit={product.baseUnit} />}
        ListEmptyComponent={
          <EmptyState
            icon={History}
            title="Sin movimientos"
            description="Aquí verás las entradas, salidas, ventas y mermas de este producto."
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { gap: spacing.lg, marginBottom: spacing.md },
  list: { paddingBottom: spacing.xxxl, flexGrow: 1 },
  summary: { gap: spacing.sm },
});