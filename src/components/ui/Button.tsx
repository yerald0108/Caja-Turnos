import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { haptics } from '@/lib/haptics';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'lg';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  trailingIcon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const palette = {
  primary: { bg: colors.primary, pressed: colors.primaryPressed, fg: colors.onPrimary },
  secondary: { bg: colors.surfaceMuted, pressed: colors.border, fg: colors.text },
  ghost: { bg: 'transparent', pressed: colors.surfaceMuted, fg: colors.text },
  danger: { bg: colors.danger, pressed: colors.dangerPressed, fg: colors.onPrimary },
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon: Icon,
  trailingIcon: TrailingIcon,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  accessibilityLabel,
}: Props) {
  const colorSet = palette[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={() => {
        haptics.press();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.lg : styles.md,
        fullWidth ? styles.fullWidth : styles.auto,
        { backgroundColor: pressed ? colorSet.pressed : colorSet.bg },
        inactive && styles.inactive,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colorSet.fg} />
      ) : (
        <>
          {Icon ? <Icon size={20} color={colorSet.fg} strokeWidth={2} /> : null}
          <AppText variant="bodyStrong" style={{ color: colorSet.fg }}>
            {label}
          </AppText>
          {TrailingIcon ? (
            <TrailingIcon size={20} color={colorSet.fg} strokeWidth={2} />
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
  },
  lg: { minHeight: 58, paddingHorizontal: spacing.xxl },
  md: { minHeight: 46, paddingHorizontal: spacing.xl },
  fullWidth: { alignSelf: 'stretch' },
  auto: { alignSelf: 'flex-start' },
  inactive: { opacity: 0.45 },
});