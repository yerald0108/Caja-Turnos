import { Minus, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { formatQuantity } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

const STEP_MILLI = 1000;

type Props = {
  quantityMilli: number;
  /** Con 0 la línea se quita de la venta. */
  onChange: (quantityMilli: number) => void;
};

const useStyles = makeStyles(({ colors }) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xs,
  },
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 40, textAlign: 'center' },
}));

export function QuantityStepper({ quantityMilli, onChange }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();

  const change = (next: number) => {
    haptics.tap();
    onChange(next);
  };

  return (
    <View style={styles.pill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Disminuir cantidad"
        hitSlop={8}
        onPress={() => change(Math.max(0, quantityMilli - STEP_MILLI))}
        style={styles.button}
      >
        <Minus size={20} color={colors.text} strokeWidth={2} />
      </Pressable>

      <AppText variant="bodyStrong" style={styles.value}>
        {formatQuantity(quantityMilli)}
      </AppText>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Aumentar cantidad"
        hitSlop={8}
        onPress={() => change(quantityMilli + STEP_MILLI)}
        style={styles.button}
      >
        <Plus size={20} color={colors.text} strokeWidth={2} />
      </Pressable>
    </View>
  );
}