import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { AppText, type TextTone } from './AppText';

type Tone = 'neutral' | 'success' | 'danger' | 'warning';

const tones: Record<Tone, { bg: string; text: TextTone }> = {
  neutral: { bg: colors.surfaceMuted, text: 'secondary' },
  success: { bg: colors.successSoft, text: 'success' },
  danger: { bg: colors.dangerSoft, text: 'danger' },
  warning: { bg: colors.warningSoft, text: 'default' },
};

type Props = { label: string; tone?: Tone };

export function Badge({ label, tone = 'neutral' }: Props) {
  const set = tones[tone];
  return (
    <View style={[styles.base, { backgroundColor: set.bg }]}>
      <AppText variant="caption" tone={set.text} style={styles.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  text: { fontWeight: '600' },
});