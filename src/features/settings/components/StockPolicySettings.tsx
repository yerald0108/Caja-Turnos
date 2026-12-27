import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import {
  STOCK_POLICIES,
  STOCK_POLICY_DESCRIPTIONS,
  STOCK_POLICY_LABELS,
} from '@/constants/stock-policy';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { spacing } from '@/theme';
import { notifyDialog } from '@/components/dialog/dialog';

export function StockPolicySettings() {
  const stockPolicy = useSettingsStore((state) => state.stockPolicy);
  const setStockPolicy = useSettingsStore((state) => state.setStockPolicy);

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Ventas sin stock suficiente</AppText>
        <AppText tone="secondary">
          Qué hace la app cuando una venta pide más producto del que hay en inventario.
        </AppText>
      </View>

      <View style={styles.wrap}>
        {STOCK_POLICIES.map((policy) => (
          <Chip
            key={policy}
            label={STOCK_POLICY_LABELS[policy]}
            selected={stockPolicy === policy}
            onPress={() => {
              setStockPolicy(policy).catch(() =>
                notifyDialog({
                  title: 'No se pudo guardar el ajuste',
                  message: 'Intenta de nuevo.',
                  tone: 'danger',
                }),
              );
            }}
          />
        ))}
      </View>

      <AppText variant="caption" tone="muted">
        {STOCK_POLICY_DESCRIPTIONS[stockPolicy]}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});