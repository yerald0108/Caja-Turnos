import { useRouter } from 'expo-router';
import { Package, Plus, Search, TriangleAlert } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import { stockLevel } from '@/domain/inventory';
import type { ProductWithPresentations } from '@/domain/models/product';
import { ProductActionsSheet } from '@/features/inventory/components/ProductActionsSheet';
import { StockMovementSheet } from '@/features/inventory/components/StockMovementSheet';
import { categoriesOf, filterCatalog } from '@/features/products/catalog';
import { CategoryChips } from '@/features/products/components/CategoryChips';
import { ProductCard } from '@/features/products/components/ProductCard';
import { useCatalog } from '@/features/products/hooks/useProducts';
import { colors, spacing } from '@/theme';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { toast } from '@/components/toast/toast';
import { haptics } from '@/lib/haptics';
import { archiveProduct } from '@/services/product.service';

export default function InventoryScreen() {
  const router = useRouter();
  const { items, error, reload } = useCatalog();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  const [actionsTarget, setActionsTarget] = useState<ProductWithPresentations | null>(null);
  const [movementTarget, setMovementTarget] = useState<ProductWithPresentations | null>(null);
  const actionsSheet = useRef<AppSheetHandle>(null);
  const movementSheet = useRef<AppSheetHandle>(null);
  /** Producto para el que se pidió registrar un movimiento mientras la hoja de opciones se cierra. */
  const pendingMovement = useRef<ProductWithPresentations | null>(null);

  const categories = useMemo(() => categoriesOf(items ?? []), [items]);
  const activeCategory = category !== null && categories.includes(category) ? category : null;
  const visible = useMemo(
    () => filterCatalog(items ?? [], query, activeCategory),
    [items, query, activeCategory],
  );

  useEffect(() => {
    if (actionsTarget) {
      actionsSheet.current?.present();
    }
  }, [actionsTarget]);

  useEffect(() => {
    if (movementTarget) {
      movementSheet.current?.present();
    }
  }, [movementTarget]);

  const openNewProduct = () => router.push('/product/new');

  const deleteProduct = async (item: ProductWithPresentations) => {
    haptics.warning();
    const confirmed = await confirmDialog({
      title: 'Eliminar producto',
      message: `"${item.name}" dejará de aparecer en Vender e Inventario. Las ventas y los reportes anteriores se conservan.`,
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await archiveProduct(item.id);
      haptics.success();
      actionsSheet.current?.dismiss();
      toast.info('Producto eliminado', item.name);
      await reload();
    } catch {
      void notifyDialog({
        title: 'No se pudo eliminar',
        message: 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  };

  if (error) {
    return (
      <Screen>
        <ScreenHeader title="Inventario" />
        <EmptyState
          icon={TriangleAlert}
          title="No se pudo cargar el inventario"
          description={error}
          actionLabel="Reintentar"
          onAction={() => {
            void reload();
          }}
        />
      </Screen>
    );
  }

  if (items === null) {
    return (
      <Screen>
        <ScreenHeader title="Inventario" />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  const hasProducts = items.length > 0;
  const restockCount = items.filter(
    (item) => stockLevel(item.stockMilli, item.minStockMilli) !== 'ok',
  ).length;

  const header = (
    <View style={styles.header}>
      <ScreenHeader
        eyebrow={`${items.length} ${items.length === 1 ? 'producto' : 'productos'}`}
        title="Inventario"
        right={
          <IconButton
            icon={Plus}
            variant="solid"
            onPress={openNewProduct}
            accessibilityLabel="Nuevo producto"
          />
        }
      />
      {restockCount > 0 ? (
        <Badge
          tone="warning"
          label={`${restockCount} ${restockCount === 1 ? 'producto' : 'productos'} por reponer`}
        />
      ) : null}
      {hasProducts ? (
        <>
        <SearchField value={query} onChangeText={setQuery} />
          <CategoryChips categories={categories} selected={activeCategory} onSelect={setCategory} />
        </>
      ) : null}
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ProductCard item={item} onPress={() => setActionsTarget(item)} />
        )}
        ListEmptyComponent={
          hasProducts ? (
            <EmptyState
              icon={Search}
              title="Sin resultados"
              description="Prueba con otro nombre o precio, o cambia la categoría."
            />
          ) : (
            <EmptyState
              icon={Package}
              title="Aún no hay productos"
              description="Crea tu primer producto para empezar a controlar el inventario."
              actionLabel="Crear producto"
              onAction={openNewProduct}
            />
          )
        }
      />

      <ProductActionsSheet
        sheetRef={actionsSheet}
        item={actionsTarget}
        onRegister={(item) => {
          pendingMovement.current = item;
          actionsSheet.current?.dismiss();
        }}
        onHistory={(item) => {
          actionsSheet.current?.dismiss();
          router.push(`/product-history/${item.id}`);
        }}
        onEdit={(item) => {
          actionsSheet.current?.dismiss();
          router.push(`/product/${item.id}`);
        }}
        onDelete={(item) => {
          void deleteProduct(item);
        }}
        onDismiss={() => {
          setActionsTarget(null);
          const pending = pendingMovement.current;
          if (pending) {
            pendingMovement.current = null;
            setMovementTarget(pending);
          }
        }}
      />

      <StockMovementSheet
        sheetRef={movementSheet}
        product={movementTarget}
        onSaved={() => {
          void reload();
        }}
        onDismiss={() => setMovementTarget(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { gap: spacing.lg, marginBottom: spacing.sm },
  list: { gap: spacing.md, paddingBottom: spacing.xxxl, flexGrow: 1 },
  columns: { justifyContent: 'space-between' },
});