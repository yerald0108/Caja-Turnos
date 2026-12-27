import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowRight, Package, Search, TriangleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import type { ProductWithPresentations } from '@/domain/models/product';
import type { Shift } from '@/domain/models/shift';
import { categoriesOf, filterCatalog } from '@/features/products/catalog';
import { CategoryChips } from '@/features/products/components/CategoryChips';
import { useCatalog } from '@/features/products/hooks/useProducts';
import { baseQuantityInCart, creditFor } from '@/features/sales/cart';
import { useCart } from '@/features/sales/hooks/useCart';
import { useNow } from '@/features/sales/hooks/useNow';
import { useCartStore } from '@/features/sales/store/cart.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { colors, spacing } from '@/theme';
import { CartSheet } from './CartSheet';
import { PausedSalesBar } from './PausedSalesBar';
import { PresentationPickerSheet } from './PresentationPickerSheet';
import { ProductGrid } from './ProductGrid';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { toast } from '@/components/toast/toast';

const CART_BAR_SPACE = 96;

export function SellContent({ shift }: { shift: Shift }) {
  const router = useRouter();
  const { items, error, reload } = useCatalog();
  const { lines, index, resolved } = useCart(items);

  const held = useCartStore((state) => state.held);
  const activeHeldId = useCartStore((state) => state.activeHeldId);
  const correction = useCartStore((state) => state.correction);
  const loadHeld = useCartStore((state) => state.loadHeld);
  const addLine = useCartStore((state) => state.addLine);
  const removeLines = useCartStore((state) => state.removeLines);
  const now = useNow();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<ProductWithPresentations | null>(null);
  const cartSheet = useRef<AppSheetHandle>(null);
  const pickerSheet = useRef<AppSheetHandle>(null);

  const stockPolicy = useSettingsStore((state) => state.stockPolicy);

  const sellable = useMemo(
    () => (items ?? []).filter((item) => item.presentations.length > 0),
    [items],
  );
  const categories = useMemo(() => categoriesOf(sellable), [sellable]);
  const activeCategory = category !== null && categories.includes(category) ? category : null;
  const visible = useMemo(
    () => filterCatalog(sellable, query, activeCategory),
    [sellable, query, activeCategory],
  );
  const visibleHeld = useMemo(
    () => held.filter((sale) => sale.id !== activeHeldId),
    [held, activeHeldId],
  );

  useEffect(() => {
    void loadHeld();
  }, [loadHeld]);

  // Si un producto de la venta fue archivado, se quita de la venta.
  const missingKey = items === null ? '' : resolved.missing.map((line) => line.presentationId).join(',');
  useEffect(() => {
    if (missingKey !== '') {
      removeLines(missingKey.split(','));
    }
  }, [missingKey, removeLines]);

  useEffect(() => {
    if (selected) {
      pickerSheet.current?.present();
    }
  }, [selected]);

  useFocusEffect(
    useCallback(() => {
      if (!useCartStore.getState().consumeOpenCartRequest()) {
        return undefined;
      }
      const timer = setTimeout(() => cartSheet.current?.present(), 300);
      return () => clearTimeout(timer);
    }, []),
  );

  if (error) {
    return (
      <EmptyState
        icon={TriangleAlert}
        title="No se pudo cargar el catálogo"
        description={error}
        actionLabel="Reintentar"
        onAction={() => {
          void reload();
        }}
      />
    );
  }

  if (items === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const cartCount = lines.length;
  const cartTotal = resolved.totals.total;

  const quickAdd = (item: ProductWithPresentations) => {
    const only = item.presentations.length === 1 ? item.presentations[0] : undefined;
    if (only) {
      const available = item.stockMilli + creditFor(correction, item.id) - baseQuantityInCart(lines, index, item.id);
      if (only.baseQuantityMilli <= available || stockPolicy === 'warn') {
        haptics.press();
        addLine(only.id, 1000);
        return;
      }
      haptics.warning();
    }
    setSelected(item);
  };

  const resume = (id: string) => {
    haptics.tap();
    void useCartStore
      .getState()
      .resumeHeld(id)
      .then(() => cartSheet.current?.present())
      .catch(() => Alert.alert('No se pudo retomar', 'Intenta de nuevo.'));
  };

  const confirmDiscardHeld = (id: string) => {
    haptics.warning();
    Alert.alert('Descartar venta pausada', 'Se perderán los productos de esta venta.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          useCartStore
            .getState()
            .discardHeld(id)
            .then(() => toast.info('Venta en pausa descartada'))
            .catch(() => toast.error('No se pudo descartar la venta'));
        },
      },
    ]);
  };

  const header =
    sellable.length > 0 ? (
      <View style={styles.header}>
      <SearchField value={query} onChangeText={setQuery} />
        <CategoryChips categories={categories} selected={activeCategory} onSelect={setCategory} />
      </View>
    ) : null;

  const empty =
    sellable.length > 0 ? (
      <EmptyState
        icon={Search}
        title="Sin resultados"
        description="Prueba con otro nombre o precio, o cambia la categoría."
      />
    ) : (
      <EmptyState
        icon={Package}
        title="No hay productos para vender"
        description="Crea productos con sus presentaciones y precios en Inventario."
        actionLabel="Crear producto"
        onAction={() => router.push('/product/new')}
      />
    );

  return (
    <View style={styles.root}>
      {visibleHeld.length > 0 ? (
        <PausedSalesBar
          sales={visibleHeld}
          index={index}
          now={now}
          onResume={resume}
          onDiscard={confirmDiscardHeld}
        />
      ) : null}

      <ProductGrid
        items={visible}
        header={header}
        empty={empty}
        bottomPadding={cartCount > 0 ? CART_BAR_SPACE : spacing.xxxl}
        onOpen={setSelected}
        onQuickAdd={quickAdd}
      />

      {cartCount > 0 ? (
        <View style={styles.cartBar}>
          <Button
            label={`Ver venta (${cartCount}) · ${formatCurrency(cartTotal)}`}
            trailingIcon={ArrowRight}
            onPress={() => cartSheet.current?.present()}
          />
        </View>
      ) : null}

      <PresentationPickerSheet
        sheetRef={pickerSheet}
        item={selected}
        inCartBaseMilli={
          selected ? baseQuantityInCart(lines, index, selected.id) - creditFor(correction, selected.id) : 0
        }
        onAdd={(presentationId, quantityMilli) => {
          haptics.success();
          addLine(presentationId, quantityMilli);
        }}
        onDismiss={() => setSelected(null)}
      />

      <CartSheet
        sheetRef={cartSheet}
        shiftId={shift.id}
        items={items}
        onChanged={() => {
          void reload();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { gap: spacing.lg, marginBottom: spacing.sm },
  cartBar: { position: 'absolute', left: 0, right: 0, bottom: spacing.lg },
});