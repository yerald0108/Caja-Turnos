import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { formatCurrency } from '@/lib/format';
import { makeStyles, radius, spacing } from '@/theme';

type Props = {
  label: string;
  total: number;
  bills: number;
  /** Texto extra bajo la etiqueta, por ejemplo el efectivo esperado. */
  hint?: string;
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...shadows.soft,
  },
  texts: { flex: 1, gap: spacing.xs },
}));

export function CashTotalBar({ label, total, bills, hint }: Props) {
  const styles = useStyles();
  const billsText = `${bills} ${bills === 1 ? 'billete' : 'billetes'}`;
  const caption = hint ? `${billsText} · ${hint}` : billsText;

  return (
    <View style={styles.bar}>
      <View style={styles.texts}>
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {caption}
        </AppText>
      </View>
      <AppText variant="title">{formatCurrency(total)}</AppText>
    </View>
  );
}