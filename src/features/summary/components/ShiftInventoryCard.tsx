import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { STOCK_MOVEMENT_LABELS } from '@/constants/stock-reasons';
import type { ShiftStockEvent } from '@/domain/models/shift-report';
import { formatTime } from '@/lib/date';
import { formatQuantity } from '@/lib/format';
import { spacing } from '@/theme';
import { StockEventRow } from './StockEventRow';

type Props = { events: readonly ShiftStockEvent[] };

export function ShiftInventoryCard({ events }: Props) {
  if (events.length === 0) {
    return null;
  }

  const entries = events.filter((event) => event.quantityMilli > 0).length;
  const exits = events.length - entries;
  const counts = `${entries} ${entries === 1 ? 'entrada' : 'entradas'} · ${exits} ${exits === 1 ? 'salida' : 'salidas'}`;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Inventario del turno</AppText>
        <AppText variant="caption" tone="muted">
          {counts}
        </AppText>
      </View>

      {events.map((event, index) => {
        const isIn = event.quantityMilli > 0;
        const parts = [STOCK_MOVEMENT_LABELS[event.type], formatTime(event.createdAt), event.note];
        return (
          <View key={event.id}>
            {index > 0 ? <Divider /> : null}
            <StockEventRow
              icon={isIn ? ArrowDownLeft : ArrowUpRight}
              tone={isIn ? 'in' : 'out'}
              title={event.productName}
              subtitle={parts.filter((part): part is string => part !== null).join(' · ')}
              amount={`${isIn ? '+' : '-'} ${formatQuantity(Math.abs(event.quantityMilli))} ${event.baseUnit}`}
            />
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  header: { gap: spacing.xs },
});