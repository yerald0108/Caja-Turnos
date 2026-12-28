import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { haptics } from '@/lib/haptics';
import { radius, useTheme } from '@/theme';

type Variant = 'soft' | 'solid' | 'plain';

type Props = {
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: Variant;
  size?: number;
  disabled?: boolean;
};

export function IconButton({
  icon: Icon,
  onPress,
  accessibilityLabel,
  variant = 'soft',
  size = 44,
  disabled = false,
}: Props) {
  const { colors } = useTheme();
  const iconColor = variant === 'solid' ? colors.onPrimary : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        haptics.press();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size },
        variant === 'soft' && { backgroundColor: colors.surfaceMuted },
        variant === 'solid' && { backgroundColor: colors.primary },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon size={Math.round(size * 0.48)} color={iconColor} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});