import { Pressable } from 'react-native';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
};

const useStyles = makeStyles(({ colors }) => ({
  base: {
    height: 42,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idle: { backgroundColor: colors.surfaceMuted },
  selected: { backgroundColor: colors.primary },
  pressed: { opacity: 0.8 },
}));

export function Chip({ label, selected = false, onPress }: Props) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        selected ? styles.selected : styles.idle,
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="label" tone={selected ? 'inverse' : 'secondary'}>
        {label}
      </AppText>
    </Pressable>
  );
}