import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { CircleCheck } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ProductCountsSection } from '@/features/product-count/components/ProductCountCard';
import { ShiftSummaryCard } from '@/features/summary/components/ShiftSummaryCard';
import { formatDate, formatTime } from '@/lib/date';
import { loadShiftDetail, type ShiftDetail } from '@/services/shift.service';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { useClosedShiftStore } from '../store/closed-shift.store';
import { ShiftCashBadge } from './ShiftCashBadge';
import { ShiftCashCard } from './ShiftCashCard';

const useStyles = makeStyles(({ colors }) => ({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.lg, paddingBottom: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  icon: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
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

/** Muestra el resumen detallado de un turno justo después de cerrarlo. */
export function ShiftClosedHost() {
  const { colors } = useTheme();
  const styles = useStyles();
  const router = useRouter();
  const shiftId = useClosedShiftStore((state) => state.shiftId);
  const clear = useClosedShiftStore((state) => state.clear);
  const sheet = useRef<AppSheetHandle>(null);
  const [detail, setDetail] = useState<ShiftDetail | null>(null);

  useEffect(() => {
    if (shiftId === null) {
      return undefined;
    }
    let cancelled = false;
    loadShiftDetail(shiftId)
      .then((loaded) => {
        if (!cancelled) {
          setDetail(loaded);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clear();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [shiftId, clear]);

  useEffect(() => {
    if (detail) {
      sheet.current?.present();
    }
  }, [detail]);

  const { shift, summary } = detail ?? {};

  return (
    <AppSheet
      ref={sheet}
      title="Resumen del cierre"
      snapPoints={['92%']}
      scrollable
      onDismiss={() => {
        setDetail(null);
        clear();
      }}
    >
      {detail && shift && summary ? (
        <View style={styles.fill}>
          <BottomSheetScrollView
            style={styles.fill}
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.hero}>
              <View style={styles.icon}>
                <CircleCheck size={36} color={colors.success} strokeWidth={1.75} />
              </View>
              <AppText variant="title">Turno cerrado</AppText>
              <AppText tone="secondary">
                {`${formatDate(shift.openedAt)} · ${formatTime(shift.openedAt)} - ${formatTime(shift.closedAt ?? shift.openedAt)}`}
              </AppText>
              <ShiftCashBadge difference={shift.cashDifference} />
            </View>

            <ShiftCashCard shift={shift} summary={summary} />
            <ShiftSummaryCard summary={summary} />
            <ProductCountsSection counts={detail.productCounts} />
          </BottomSheetScrollView>

          <View style={styles.actions}>
            <Button
              label="Ver turno"
              variant="secondary"
              fullWidth={false}
              style={styles.secondary}
              onPress={() => {
                const id = shift.id;
                sheet.current?.dismiss();
                router.push(`/shifts/${id}`);
              }}
            />
            <Button
              label="Listo"
              fullWidth={false}
              style={styles.primary}
              onPress={() => sheet.current?.dismiss()}
            />
          </View>
        </View>
      ) : null}
    </AppSheet>
  );
}