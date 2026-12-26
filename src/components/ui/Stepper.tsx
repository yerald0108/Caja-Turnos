import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { haptics } from '@/lib/haptics';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
};

const round = (n: number) => Math.round(n * 1000) / 1000;

export function Stepper({ value, onChange, min = 0, max = Number.POSITIVE_INFINITY, step = 1 }: Props) {
  const canDecrease = value > min;
  const canIncrease = value < max;

  const change = (delta: number) => {
    const next = Math.min(max, Math.max(min, round(value + delta)));
    if (next !== value) {
      haptics.tap();
      onChange(next);
    }
  };

  return (
    <View style={styles.pill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Disminuir cantidad"
        disabled={!canDecrease}
        hitSlop={8}
        onPress={() => change(-step)}
        style={[styles.button, !canDecrease && styles.disabled]}
      >
        <Minus size={20} color={colors.text} strokeWidth={2} />
      </Pressable>

      <AppText variant="bodyStrong" style={styles.value}>
        {String(value)}
      </AppText>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Aumentar cantidad"
        disabled={!canIncrease}
        hitSlop={8}
        onPress={() => change(step)}
        style={[styles.button, !canIncrease && styles.disabled]}
      >
        <Plus size={20} color={colors.text} strokeWidth={2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xs,
  },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { minWidth: 40, textAlign: 'center' },
  disabled: { opacity: 0.35 },
});