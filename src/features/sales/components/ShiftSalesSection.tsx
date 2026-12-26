import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { useShiftSales } from '@/features/sales/hooks/useShiftSales';
import { spacing } from '@/theme';
import { SaleListItem } from './SaleListItem';

export function ShiftSalesSection({ shiftId }: { shiftId: string }) {
  const router = useRouter();
  const { entries, error } = useShiftSales(shiftId);

  if (error) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">Ventas del turno</AppText>
        <AppText tone="danger">{`No se pudieron cargar las ventas: ${error}`}</AppText>
      </Card>
    );
  }

  if (entries === null) {
    return null;
  }

  const voidedCount = entries.filter((entry) => entry.sale.status === 'voided').length;
  const completedCount = entries.length - voidedCount;
  const counts = `${completedCount} ${completedCount === 1 ? 'cobrada' : 'cobradas'}${
    voidedCount > 0 ? ` · ${voidedCount} ${voidedCount === 1 ? 'anulada' : 'anuladas'}` : ''
  }`;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Ventas del turno</AppText>
        <AppText variant="caption" tone="muted">
          {counts}
        </AppText>
      </View>

      {entries.length === 0 ? (
        <AppText tone="secondary">Aún no hay ventas en este turno.</AppText>
      ) : (
        entries.map((entry, index) => (
          <View key={entry.sale.id}>
            {index > 0 ? <Divider /> : null}
            <SaleListItem entry={entry} onPress={() => router.push(`/sale/${entry.sale.id}`)} />
          </View>
        ))
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});