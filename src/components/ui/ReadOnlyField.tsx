import { Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  value: string;
  hint?: string;
};

/** Un campo que se ve como los demás pero no se puede editar. */
export function ReadOnlyField({ label, value, hint }: Props) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="label" tone="secondary">
        {label}
      </AppText>
      <View style={styles.field}>
        <AppText variant="bodyStrong" style={styles.value}>
          {value}
        </AppText>
        <Lock size={18} color={colors.textMuted} strokeWidth={1.75} />
      </View>
      {hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  value: { flex: 1 },
});