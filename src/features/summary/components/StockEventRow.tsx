import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing, useTheme } from '@/theme';

type Props = {
  icon: LucideIcon;
  /** "in" entra (verde) y "out" sale (rojo). */
  tone: 'in' | 'out';
  title: string;
  subtitle: string;
  amount: string;
  /** Texto pequeño bajo el monto. */
  caption?: string;
};

export function StockEventRow({ icon: Icon, tone, title, subtitle, amount, caption }: Props) {
  const { colors } = useTheme();
  const isIn = tone === 'in';

  return (
    <View style={styles.row}>
      <View
        style={[styles.iconWrap, { backgroundColor: isIn ? colors.successSoft : colors.dangerSoft }]}
      >
        <Icon size={20} color={isIn ? colors.success : colors.danger} strokeWidth={2} />
      </View>

      <View style={styles.texts}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>

      <View style={styles.amounts}>
        <AppText variant="bodyStrong" tone={isIn ? 'success' : 'danger'}>
          {amount}
        </AppText>
        {caption ? (
          <AppText variant="caption" tone="muted">
            {caption}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.xs },
  amounts: { alignItems: 'flex-end', gap: spacing.xs },
});