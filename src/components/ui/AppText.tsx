import { Text, type TextProps } from 'react-native';
import { colors, typography, type TypographyVariant } from '@/theme';

const tones = {
  default: colors.text,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  inverse: colors.onPrimary,
  success: colors.success,
  danger: colors.danger,
} as const;

export type TextTone = keyof typeof tones;

type Props = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
};

export function AppText({ variant = 'body', tone = 'default', style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[typography[variant], { color: tones[tone] }, style]}
      {...rest}
    />
  );
}