import {
  CircleAlert,
  CircleCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { Reconciliation, ReconciliationStatus } from '@/domain/cash-reconciliation';
import { formatCurrency } from '@/lib/format';
import { radius, spacing, useTheme, type ColorKey } from '@/theme';

type Context = 'closing' | 'transfers';

type Props = {
  reconciliation: Reconciliation;
  /** "closing" compara el efectivo de la caja; "transfers" compara las transferencias. */
  context: Context;
};

const LOOK: Record<
  ReconciliationStatus,
  { background: ColorKey; color: ColorKey; icon: LucideIcon }
> = {
  balanced: { background: 'successSoft', color: 'success', icon: CircleCheck },
  short: { background: 'dangerSoft', color: 'danger', icon: TriangleAlert },
  over: { background: 'warningSoft', color: 'warning', icon: CircleAlert },
};

function messageFor(reconciliation: Reconciliation, context: Context): string {
  const amount = formatCurrency(reconciliation.amount);
  const transfers = context === 'transfers';

  switch (reconciliation.status) {
    case 'balanced':
      return transfers ? 'Las transferencias cuadran' : 'La caja cuadra';
    case 'short':
      return transfers ? `Faltan ${amount} en transferencias` : `Faltan ${amount}`;
    case 'over':
      return transfers ? `Sobran ${amount} en transferencias` : `Sobran ${amount}`;
  }
}

export function ReconciliationBadge({ reconciliation, context }: Props) {
  const { colors } = useTheme();
  const look = LOOK[reconciliation.status];
  const Icon = look.icon;

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: colors[look.background] }]}
    >
      <Icon size={22} color={colors[look.color]} strokeWidth={2} />
      <AppText variant="bodyStrong" style={[styles.text, { color: colors[look.color] }]}>
        {messageFor(reconciliation, context)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});