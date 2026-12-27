import type { ReactElement } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import type { ProductWithPresentations } from '@/domain/models/product';
import { spacing } from '@/theme';
import { SaleProductCard } from './SaleProductCard';

type Props = {
  items: ProductWithPresentations[];
  header: ReactElement | null;
  empty: ReactElement;
  /** Espacio al final para que la barra "Ver venta" no tape el último producto. */
  bottomPadding: number;
  /** Unidades de cada producto en la venta actual, en milésimas. */
  unitsInSale: ReadonlyMap<string, number>;
  onOpen: (item: ProductWithPresentations) => void;
  onQuickAdd: (item: ProductWithPresentations) => void;
  onRemoveOne: (item: ProductWithPresentations) => void;
};

export function ProductGrid({
  items,
  header,
  empty,
  bottomPadding,
  unitsInSale,
  onOpen,
  onQuickAdd,
  onRemoveOne,
}: Props) {
  return (
    <FlatList
      data={items}
      extraData={unitsInSale}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.columns}
      contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={empty}
      renderItem={({ item }) => (
        <SaleProductCard
          item={item}
          unitsInSale={unitsInSale.get(item.id) ?? 0}
          onOpen={() => onOpen(item)}
          onQuickAdd={() => onQuickAdd(item)}
          onRemoveOne={() => onRemoveOne(item)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingTop: spacing.lg, flexGrow: 1 },
  columns: { justifyContent: 'space-between' },
});