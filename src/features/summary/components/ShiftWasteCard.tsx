import { Trash2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { WASTE_REASON_LABELS, type WasteReason } from '@/constants/stock-reasons';
import type { ShiftStockEvent } from '@/domain/models/shift-report';
import { stockEventCostMilli, wasteTotalCost } from '@/domain/shift-report';
import { formatTime } from '@/lib/date';
import { formatCurrency, formatQuantity } from '@/lib/format';
import { spacing } from '@/theme';
import { StockEventRow } from './StockEventRow';

type Props = { events: readonly ShiftStockEvent[] };

function reasonLabel(reason: string | null): string | null {
  return reason !== null && reason in WASTE_REASON_LABELS
    ? WASTE_REASON_LABELS[reason as WasteReason]
    : null;
}

export function ShiftWasteCard({ events }: Props) {
  if (events.length === 0) {
    return null;
  }

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Mermas</AppText>
        <AppText variant="bodyStrong" tone="danger">
          {`- ${formatCurrency(wasteTotalCost(events))}`}
        </AppText>
      </View>

      {events.map((event, index) => {
        const parts = [reasonLabel(event.reason), formatTime(event.createdAt), event.note];
        return (
          <View key={event.id}>
            {index > 0 ? <Divider /> : null}
            <StockEventRow
              icon={Trash2}
              tone="out"
              title={event.productName}
              subtitle={parts.filter((part): part is string => part !== null).join(' · ')}
              amount={`- ${formatQuantity(Math.abs(event.quantityMilli))} ${event.baseUnit}`}
              caption={`${formatQuantity(stockEventCostMilli(event))} CUP`}
            />
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});