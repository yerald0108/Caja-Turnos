import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowRight, Package, Search, Trash2, TriangleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import {
  lastLineOfProduct,
  quantityAfterRemovingOne,
  unitsByProduct,
} from '@/domain/cart-units';
import type { ProductWithPresentations } from '@/domain/models/product';
import type { Shift } from '@/domain/models/shift';
import { categoriesOf, filterCatalog } from '@/features/products/catalog';
import { CategoryChips } from '@/features/products/components/CategoryChips';
import { useCatalog } from '@/features/products/hooks/useProducts';
import { baseQuantityInCart, creditFor } from '@/features/sales/cart';
import { useCart } from '@/features/sales/hooks/useCart';
import { useNow } from '@/features/sales/hooks/useNow';
import { useCartStore } from '@/features/sales/store/cart.store';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { colors, spacing } from '@/theme';
import { CartSheet } from './CartSheet';
import { PausedSalesBar } from './PausedSalesBar';
import { PresentationPickerSheet } from './PresentationPickerSheet';
import { ProductGrid } from './ProductGrid';
import { SelectionBanner, type Selection } from './SelectionBanner';

const CART_BAR_SPACE = 96;

export function SellContent({ shift }: { shift: Shift }) {
  const router = useRouter();
  const { items, error, reload } = useCatalog();
  const { lines, index, resolved } = useCart(items);

  const held = useCartStore((state) => state.held);
  const activeHeldId = useCartStore((state) => state.activeHeldId);
  const correction = useCartStore((state) => state.correction);
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);
  const loadHeld = useCartStore((state) => state.loadHeld);
  const addLine = useCartStore((state) => state.addLine);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeLines = useCartStore((state) => state.removeLines);
  const now = useNow();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<ProductWithPresentations | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const selectionKey = useRef(0);
  const cartSheet = useRef<AppSheetHandle>(null);
  const pickerSheet = useRef<AppSheetHandle>(null);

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
  const unitsInSale = useMemo(
    () => unitsByProduct(lines, (presentationId) => index.get(presentationId)?.product.id),
    [lines, index],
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
  const productIdOf = (presentationId: string) => index.get(presentationId)?.product.id;

  /** Muestra el aviso con la cantidad actual de ese producto en la venta. */
  const announce = (item: ProductWithPresentations, presentationName: string | null) => {
    selectionKey.current += 1;
    setSelection({
      key: selectionKey.current,
      productId: item.id,
      name: item.name,
      presentation: item.presentations.length > 1 ? presentationName : null,
    });
  };

  const quickAdd = (item: ProductWithPresentations) => {
    const only = item.presentations.length === 1 ? item.presentations[0] : undefined;
    if (only) {
      const available =
        item.stockMilli + creditFor(correction, item.id) - baseQuantityInCart(lines, index, item.id);
      if (only.baseQuantityMilli <= available || stockPolicy === 'warn') {
        haptics.press();
        addLine(only.id, 1000);
        announce(item, null);
        return;
      }
      haptics.warning();
    }
    setSelected(item);
  };

  /** Quita una unidad de la última presentación agregada de ese producto. */
  const removeOne = (item: ProductWithPresentations) => {
    const line = lastLineOfProduct(lines, productIdOf, item.id);
    if (!line) {
      return;
    }
    haptics.tap();
    setQuantity(line.presentationId, quantityAfterRemovingOne(line.quantityMilli));
    announce(item, index.get(line.presentationId)?.presentation.name ?? null);
  };

  const discardSale = async () => {
    haptics.warning();
    const confirmed = await confirmDialog({
      title: 'Vaciar la venta',
      message: correction
        ? `Se descartará la corrección. La venta #${correction.number} queda como estaba.`
        : 'Se quitarán todos los productos de la venta actual.',
      confirmLabel: 'Vaciar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await useCartStore.getState().discardCurrent();
      setSelection(null);
      toast.info('Venta descartada');
    } catch {
      void notifyDialog({
        title: 'No se pudo descartar',
        message: 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  };

  const resume = (id: string) => {
    haptics.tap();
    useCartStore
      .getState()
      .resumeHeld(id)
      .then(() => cartSheet.current?.present())
      .catch(() =>
        notifyDialog({ title: 'No se pudo retomar', message: 'Intenta de nuevo.', tone: 'danger' }),
      );
  };

  const confirmDiscardHeld = async (id: string) => {
    haptics.warning();
    const confirmed = await confirmDialog({
      title: 'Descartar venta pausada',
      message: 'Se perderán los productos de esta venta.',
      confirmLabel: 'Descartar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await useCartStore.getState().discardHeld(id);
      toast.info('Venta en pausa descartada');
    } catch {
      toast.error('No se pudo descartar la venta');
    }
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
          onDiscard={(id) => {
            void confirmDiscardHeld(id);
          }}
        />
      ) : null}

      <ProductGrid
        items={visible}
        header={header}
        empty={empty}
        bottomPadding={cartCount > 0 ? CART_BAR_SPACE : spacing.xxxl}
        unitsInSale={unitsInSale}
        onOpen={setSelected}
        onQuickAdd={quickAdd}
        onRemoveOne={removeOne}
      />

      <SelectionBanner
        selection={selection}
        count={selection ? (unitsInSale.get(selection.productId) ?? 0) : 0}
      />

      {cartCount > 0 ? (
        <View style={styles.cartBar}>
          <IconButton
            icon={Trash2}
            size={58}
            accessibilityLabel="Vaciar la venta"
            onPress={() => {
              void discardSale();
            }}
          />
          <Button
            label={`Ver venta (${cartCount}) · ${formatCurrency(cartTotal)}`}
            trailingIcon={ArrowRight}
            fullWidth={false}
            style={styles.cartButton}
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
          if (selected) {
            announce(selected, index.get(presentationId)?.presentation.name ?? null);
          }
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
  cartBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cartButton: { flex: 1 },
});