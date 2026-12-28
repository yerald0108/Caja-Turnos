import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Minus, Package, Plus } from 'lucide-react-native';
import type { RefObject } from 'react';
import { View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { TextField } from '@/components/ui/TextField';
import { ValueRow } from '@/components/ui/ValueRow';
import type { ProductCountKind } from '@/domain/models/product-count';
import {
  countStatus,
  parseCounted,
  stepCountText,
  type CountCandidate,
} from '@/domain/product-count';
import { quantityToInput } from '@/domain/quantity';
import { formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing } from '@/theme';
import { CountStatusBadge } from './CountStatusBadge';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  kind: ProductCountKind;
  candidates: readonly CountCandidate[];
  /** Lo escrito en el campo de cada producto. */
  texts: Readonly<Record<string, string>>;
  onTextChange: (productId: string, text: string) => void;
  index: number;
  onIndexChange: (index: number) => void;
  onFinish: () => void;
};

const useStyles = makeStyles(({ colors }) => ({
  fill: { flex: 1, gap: spacing.md },
  flex: { flex: 1 },
  scroll: { gap: spacing.xl, paddingBottom: spacing.lg },
  progress: { gap: spacing.sm },
  progressTexts: { flexDirection: 'row', justifyContent: 'space-between' },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
  },
  fillBar: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  texts: { gap: spacing.xs },
  rows: { gap: spacing.md },
  counter: { gap: spacing.lg },
  counterRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  status: { alignItems: 'flex-start' },
  actions: {
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  row: { flexDirection: 'row', gap: spacing.md },
}));

export function ProductCountSheet({
  sheetRef,
  kind,
  candidates,
  texts,
  onTextChange,
  index,
  onIndexChange,
  onFinish,
}: Props) {
  return (
    <AppSheet
      ref={sheetRef}
      title="Contar productos"
      snapPoints={['90%']}
      scrollable
      stackBehavior="push"
    >
      <CountContent
        kind={kind}
        candidates={candidates}
        texts={texts}
        onTextChange={onTextChange}
        index={index}
        onIndexChange={onIndexChange}
        onFinish={onFinish}
        onClose={() => sheetRef.current?.dismiss()}
      />
    </AppSheet>
  );
}

type ContentProps = Omit<Props, 'sheetRef'> & { onClose: () => void };

function CountContent({
  kind,
  candidates,
  texts,
  onTextChange,
  index,
  onIndexChange,
  onFinish,
  onClose,
}: ContentProps) {
  const styles = useStyles();
  const product = candidates[index];

  if (!product) {
    return (
      <EmptyState
        icon={Package}
        title="No hay productos para contar"
        description="Solo se cuentan los productos con stock, o los que se agotaron durante el turno."
        actionLabel="Cerrar"
        onAction={onClose}
      />
    );
  }

  const total = candidates.length;
  const isLast = index === total - 1;
  const text = texts[product.productId] ?? '';
  const parsed = parseCounted(text);
  const counted = parsed.kind === 'value' ? parsed.milli : null;
  const status = countStatus(product.expectedMilli, counted);
  const difference = counted === null ? 0 : counted - product.expectedMilli;
  const doneCount = candidates.filter(
    (candidate) => parseCounted(texts[candidate.productId] ?? '').kind === 'value',
  ).length;

  const set = (next: string) => onTextChange(product.productId, next);
  const step = (delta: number) => {
    haptics.tap();
    set(stepCountText(text, delta));
  };

  return (
    <View style={styles.fill}>
      <BottomSheetScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progress}>
          <View style={styles.progressTexts}>
            <AppText variant="caption" tone="secondary">
              {`Producto ${index + 1} de ${total}`}
            </AppText>
            <AppText variant="caption" tone="muted">
              {`${doneCount} contados`}
            </AppText>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fillBar,
                { width: `${Math.round(((index + 1) / total) * 100)}%` as const },
              ]}
            />
          </View>
        </View>

        <View style={styles.texts}>
          <AppText variant="display" numberOfLines={2}>
            {product.name}
          </AppText>
          <AppText tone="secondary">{`Se cuenta en ${product.baseUnit}`}</AppText>
        </View>

        <View style={styles.rows}>
          {kind === 'closing' ? (
            <>
              <ValueRow
                label="Había al empezar el turno"
                value={`${formatQuantity(product.startMilli)} ${product.baseUnit}`}
              />
              <ValueRow
                label="Vendidos"
                value={`- ${formatQuantity(product.soldMilli)} ${product.baseUnit}`}
              />
              {product.otherMilli !== 0 ? (
                <ValueRow
                  label="Otros movimientos"
                  hint="Entradas, salidas y mermas del turno"
                  value={`${product.otherMilli > 0 ? '+' : '-'} ${formatQuantity(Math.abs(product.otherMilli))} ${product.baseUnit}`}
                />
              ) : null}
              <ValueRow
                label="Debería haber"
                value={`${formatQuantity(product.expectedMilli)} ${product.baseUnit}`}
                strong
              />
            </>
          ) : (
            <ValueRow
              label="Según el inventario"
              value={`${formatQuantity(product.expectedMilli)} ${product.baseUnit}`}
              strong
            />
          )}
        </View>

        <View style={styles.counter}>
          <AppText variant="heading">¿Cuántos hay ahora?</AppText>
          <View style={styles.counterRow}>
            <IconButton icon={Minus} accessibilityLabel="Disminuir" onPress={() => step(-1000)} />
            <View style={styles.flex}>
              <TextField
                inSheet
                placeholder="Contar"
                value={text}
                onChangeText={set}
                keyboardType="decimal-pad"
                selectTextOnFocus
                suffix={product.baseUnit}
                error={parsed.kind === 'invalid' ? 'Cantidad no válida' : undefined}
              />
            </View>
            <IconButton icon={Plus} accessibilityLabel="Aumentar" onPress={() => step(1000)} />
          </View>

          <Button
            label="Poner lo que debería haber"
            variant="secondary"
            size="md"
            onPress={() => {
              haptics.tap();
              set(quantityToInput(Math.max(0, product.expectedMilli)));
            }}
          />

          <View style={styles.status}>
            <CountStatusBadge status={status} differenceMilli={difference} unit={product.baseUnit} />
          </View>
        </View>
      </BottomSheetScrollView>

      <View style={styles.actions}>
        <View style={styles.row}>
          <Button
            label="Anterior"
            variant="secondary"
            fullWidth={false}
            style={styles.flex}
            disabled={index === 0}
            onPress={() => onIndexChange(index - 1)}
          />
          <Button
            label={isLast ? 'Ver resumen' : 'Siguiente'}
            fullWidth={false}
            style={styles.flex}
            onPress={() => (isLast ? onFinish() : onIndexChange(index + 1))}
          />
        </View>
        {!isLast ? (
          <Button label="Terminar conteo" variant="ghost" size="md" onPress={onFinish} />
        ) : null}
      </View>
    </View>
  );
}