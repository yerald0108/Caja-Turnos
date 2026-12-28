import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { ProductCount, ShiftProductCounts } from '@/domain/models/product-count';
import { summarizeCount } from '@/domain/product-count';
import { formatDateTime } from '@/lib/date';
import { spacing } from '@/theme';
import { CountStats } from './CountStats';
import { CountSummarySheet } from './CountSummarySheet';

type CardProps = { title: string; count: ProductCount };

function ProductCountCard({ title, count }: CardProps) {
  const sheet = useRef<AppSheetHandle>(null);
  const summary = summarizeCount(count.lines);

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" tone="muted">
          {`${formatDateTime(count.createdAt)} · ${summary.total} ${summary.total === 1 ? 'producto' : 'productos'}`}
        </AppText>
      </View>

      <CountStats summary={summary} />

      <Button
        label="Ver detalle del conteo"
        variant="secondary"
        size="md"
        onPress={() => sheet.current?.present()}
      />

      <CountSummarySheet
        sheetRef={sheet}
        title={title}
        lines={count.lines}
        showSold={count.kind === 'closing'}
        mode="saved"
      />
    </Card>
  );
}

/** Los conteos de productos de un turno: al empezar y al cerrar. */
export function ProductCountsSection({ counts }: { counts: ShiftProductCounts }) {
  if (!counts.opening && !counts.closing) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">Conteo de productos</AppText>
        <AppText tone="secondary">No se hizo conteo de productos en este turno.</AppText>
      </Card>
    );
  }

  return (
    <>
      {counts.opening ? (
        <ProductCountCard title="Conteo al empezar el turno" count={counts.opening} />
      ) : null}
      {counts.closing ? (
        <ProductCountCard title="Conteo al cerrar el turno" count={counts.closing} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
});