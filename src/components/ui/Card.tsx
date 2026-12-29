import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, radius, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  /** Al mantener presionada la tarjeta. */
  onLongPress?: () => void;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...shadows.soft,
  },
  padded: { padding: spacing.lg },
  pressed: { opacity: 0.85 },
}));

export function Card({
  children,
  onPress,
  onLongPress,
  padded = true,
  style,
  accessibilityLabel,
}: Props) {
  const styles = useStyles();
  const base = [styles.card, padded && styles.padded, style];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
        style={({ pressed }) => [base, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={base}>{children}</View>;
}