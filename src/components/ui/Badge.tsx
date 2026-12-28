import { StyleSheet, View } from 'react-native';
import { radius, spacing, useTheme, type ColorKey } from '@/theme';
import { AppText, type TextTone } from './AppText';

type Tone = 'neutral' | 'success' | 'danger' | 'warning';

const TONES: Record<Tone, { background: ColorKey; text: TextTone }> = {
  neutral: { background: 'surfaceMuted', text: 'secondary' },
  success: { background: 'successSoft', text: 'success' },
  danger: { background: 'dangerSoft', text: 'danger' },
  warning: { background: 'warningSoft', text: 'default' },
};

type Props = { label: string; tone?: Tone };

export function Badge({ label, tone = 'neutral' }: Props) {
  const { colors } = useTheme();
  const look = TONES[tone];

  return (
    <View style={[styles.base, { backgroundColor: colors[look.background] }]}>
      <AppText variant="caption" tone={look.text} style={styles.text}>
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