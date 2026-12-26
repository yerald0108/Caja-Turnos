import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { ValueRow } from '@/components/ui/ValueRow';
import type { CountRow } from '@/domain/cash-count';
import { formatCurrency, formatMoney } from '@/lib/format';
import { spacing } from '@/theme';

type Props = { rows: readonly CountRow[] };

export function ClosingCountCard({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <Card style={styles.card}>
        <AppText variant="heading">Conteo de billetes</AppText>
        <AppText tone="secondary">No se guardó un conteo de billetes en este cierre.</AppText>
      </Card>
    );
  }

  const ordered = [...rows].sort((a, b) => b.denomination - a.denomination);
  const bills = ordered.reduce((sum, row) => sum + row.quantity, 0);
  const total = ordered.reduce((sum, row) => sum + row.denomination * row.quantity, 0);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Conteo de billetes</AppText>
        <AppText variant="caption" tone="muted">
          {`${bills} ${bills === 1 ? 'billete' : 'billetes'}`}
        </AppText>
      </View>

      {ordered.map((row) => (
        <ValueRow
          key={row.denomination}
          label={`${formatMoney(row.denomination)} x ${row.quantity}`}
          value={formatCurrency(row.denomination * row.quantity)}
        />
      ))}

      <Divider />
      <ValueRow label="Total contado" value={formatCurrency(total)} strong />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});