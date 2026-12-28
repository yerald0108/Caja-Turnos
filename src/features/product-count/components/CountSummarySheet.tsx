import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { RefObject } from 'react';
import { View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { Button } from '@/components/ui/Button';
import type { ProductCountLine } from '@/domain/models/product-count';
import { makeStyles, spacing } from '@/theme';
import { CountSummaryView } from './CountSummaryView';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  title?: string;
  lines: readonly ProductCountLine[];
  showSold: boolean;
  /** "draft": se acaba de contar y hay que confirmar. "saved": es solo para consultar. */
  mode: 'draft' | 'saved';
  onConfirm?: () => void;
  onBack?: () => void;
};

const useStyles = makeStyles(({ colors }) => ({
  fill: { flex: 1, gap: spacing.md },
  scroll: { paddingBottom: spacing.lg },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  secondary: { flex: 1 },
  primary: { flex: 2 },
}));

export function CountSummarySheet({
  sheetRef,
  title = 'Resumen del conteo',
  lines,
  showSold,
  mode,
  onConfirm,
  onBack,
}: Props) {
  const styles = useStyles();

  return (
    <AppSheet ref={sheetRef} title={title} snapPoints={['90%']} scrollable stackBehavior="push">
      <View style={styles.fill}>
        <BottomSheetScrollView
          style={styles.fill}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <CountSummaryView lines={lines} showSold={showSold} />
        </BottomSheetScrollView>

        <View style={styles.actions}>
          {mode === 'draft' ? (
            <>
              <Button
                label="Volver a contar"
                variant="secondary"
                fullWidth={false}
                style={styles.secondary}
                onPress={() => onBack?.()}
              />
              <Button
                label="Confirmar conteo"
                fullWidth={false}
                style={styles.primary}
                onPress={() => onConfirm?.()}
              />
            </>
          ) : (
            <Button label="Cerrar" onPress={() => sheetRef.current?.dismiss()} />
          )}
        </View>
      </View>
    </AppSheet>
  );
}