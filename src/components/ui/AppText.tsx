import { Text, type TextProps } from 'react-native';
import { typography, useTheme, type Palette, type TypographyVariant } from '@/theme';

export type TextTone = 'default' | 'secondary' | 'muted' | 'inverse' | 'success' | 'danger';

const TONE_COLOR = {
  default: 'text',
  secondary: 'textSecondary',
  muted: 'textMuted',
  inverse: 'onPrimary',
  success: 'success',
  danger: 'danger',
} as const satisfies Record<TextTone, keyof Palette>;

type Props = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
};

export function AppText({ variant = 'body', tone = 'default', style, ...rest }: Props) {
  const { colors } = useTheme();

  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[typography[variant], { color: colors[TONE_COLOR[tone]] }, style]}
      {...rest}
    />
  );
}