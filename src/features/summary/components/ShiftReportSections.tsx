import { StyleSheet } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { splitStockEvents } from '@/domain/shift-report';
import { useShiftReport } from '@/features/summary/hooks/useShiftReport';
import { spacing } from '@/theme';
import { ShiftInventoryCard } from './ShiftInventoryCard';
import { ShiftWasteCard } from './ShiftWasteCard';
import { TopProductsList } from './TopProductsList';

/** Productos más vendidos, mermas e inventario de un turno. Funciona con turnos abiertos y cerrados. */
export function ShiftReportSections({ shiftId }: { shiftId: string }) {
  const { report, error } = useShiftReport(shiftId);

  if (error) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">No se pudo cargar el reporte del turno</AppText>
        <AppText tone="danger">{error}</AppText>
      </Card>
    );
  }

  if (!report) {
    return null;
  }

  const { wastes, inventory } = splitStockEvents(report.stockEvents);

  return (
    <>
      <TopProductsList products={report.topProducts} />
      <ShiftWasteCard events={wastes} />
      <ShiftInventoryCard events={inventory} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
});