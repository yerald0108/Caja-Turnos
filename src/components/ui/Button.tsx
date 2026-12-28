import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { haptics } from '@/lib/haptics';
import { radius, spacing, useTheme, type ColorKey } from '@/theme';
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

const VARIANTS = {
  primary: { background: 'primary', pressed: 'primaryPressed', foreground: 'onPrimary' },
  secondary: { background: 'surfaceMuted', pressed: 'border', foreground: 'text' },
  ghost: { background: null, pressed: 'surfaceMuted', foreground: 'text' },
  danger: { background: 'danger', pressed: 'dangerPressed', foreground: 'onPrimary' },
} as const satisfies Record<
  Variant,
  { background: ColorKey | null; pressed: ColorKey; foreground: ColorKey }
>;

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
  const { colors } = useTheme();
  const look = VARIANTS[variant];
  const foreground = colors[look.foreground];
  const background = look.background === null ? 'transparent' : colors[look.background];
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
        { backgroundColor: pressed ? colors[look.pressed] : background },
        inactive && styles.inactive,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <>
          {Icon ? <Icon size={20} color={foreground} strokeWidth={2} /> : null}
          <AppText variant="bodyStrong" style={{ color: foreground }}>
            {label}
          </AppText>
          {TrailingIcon ? <TrailingIcon size={20} color={foreground} strokeWidth={2} /> : null}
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