import { ArrowLeftRight, History, Pencil, Trash2 } from 'lucide-react-native';
import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { stockLevel } from '@/domain/inventory';
import type { ProductWithPresentations } from '@/domain/models/product';
import { ProductPhoto } from '@/features/products/components/ProductPhoto';
import { formatQuantity } from '@/lib/format';
import { radius, spacing } from '@/theme';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  item: ProductWithPresentations | null;
  onRegister: (item: ProductWithPresentations) => void;
  onHistory: (item: ProductWithPresentations) => void;
  onEdit: (item: ProductWithPresentations) => void;
  onDelete: (item: ProductWithPresentations) => void;
  onDismiss: () => void;
};

export function ProductActionsSheet({
  sheetRef,
  item,
  onRegister,
  onHistory,
  onEdit,
  onDelete,
  onDismiss,
}: Props) {
  return (
    <AppSheet ref={sheetRef} title={item?.name} onDismiss={onDismiss}>
      {item ? (
        <ActionsContent
          item={item}
          onRegister={onRegister}
          onHistory={onHistory}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ) : null}
    </AppSheet>
  );
}

type ContentProps = {
  item: ProductWithPresentations;
  onRegister: (item: ProductWithPresentations) => void;
  onHistory: (item: ProductWithPresentations) => void;
  onEdit: (item: ProductWithPresentations) => void;
  onDelete: (item: ProductWithPresentations) => void;
};

function ActionsContent({ item, onRegister, onHistory, onEdit, onDelete }: ContentProps) {
  const level = stockLevel(item.stockMilli, item.minStockMilli);

  return (
    <View style={styles.content}>
      <ProductPhoto uri={item.photoUri} name={item.name} style={styles.photo} />

      <View style={styles.info}>
        <AppText variant="display">{`${formatQuantity(item.stockMilli)} ${item.baseUnit}`}</AppText>
        {level === 'out' ? <Badge label="Sin stock" tone="danger" /> : null}
        {level === 'low' ? <Badge label="Poco stock" tone="warning" /> : null}
        <AppText variant="caption" tone="secondary">
          {`Costo: ${formatQuantity(item.costPerBaseMilli)} CUP por unidad base`}
        </AppText>
        {item.minStockMilli > 0 ? (
          <AppText variant="caption" tone="secondary">
            {`Stock mínimo: ${formatQuantity(item.minStockMilli)} ${item.baseUnit}`}
          </AppText>
        ) : null}
      </View>

      <Button
        label="Registrar movimiento"
        icon={ArrowLeftRight}
        onPress={() => onRegister(item)}
      />
      <Button
        label="Ver historial"
        icon={History}
        variant="secondary"
        onPress={() => onHistory(item)}
      />
      <Button label="Editar producto" icon={Pencil} variant="ghost" onPress={() => onEdit(item)} />
      <Button
        label="Eliminar producto"
        icon={Trash2}
        variant="danger"
        onPress={() => onDelete(item)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg },
  info: { gap: spacing.sm, marginBottom: spacing.sm },
});