import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { Minus, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Divider } from '@/components/ui/Divider';
import {
  BILL_DENOMINATIONS_DESC,
  MAX_BILL_COUNT,
  type Denomination,
} from '@/constants/denominations';
import type { CashCounts } from '@/domain/cash-count';
import { formatMoney } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  counts: CashCounts;
  onSet: (denomination: Denomination, quantity: number) => void;
  onAdjust: (denomination: Denomination, delta: number) => void;
};

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  label: { gap: spacing.xs },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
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
  disabled: { opacity: 0.35 },
  input: {
    ...typography.bodyStrong,
    color: colors.text,
    width: 64,
    height: 44,
    textAlign: 'center',
    padding: 0,
  },
}));

export function BillCounter({ counts, onSet, onAdjust }: Props) {
  return (
    <View>
      {BILL_DENOMINATIONS_DESC.map((denomination, index) => (
        <View key={denomination}>
          {index > 0 ? <Divider /> : null}
          <BillRow
            denomination={denomination}
            quantity={counts[denomination]}
            onSet={onSet}
            onAdjust={onAdjust}
          />
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  denomination: Denomination;
  quantity: number;
  onSet: (denomination: Denomination, quantity: number) => void;
  onAdjust: (denomination: Denomination, delta: number) => void;
};

function BillRow({ denomination, quantity, onSet, onAdjust }: RowProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  const adjust = (delta: number) => {
    haptics.tap();
    onAdjust(denomination, delta);
  };

  return (
    <View style={styles.row}>
      <View style={styles.label}>
        <AppText variant="bodyStrong">{formatMoney(denomination)}</AppText>
        <AppText variant="caption" tone={quantity > 0 ? 'secondary' : 'muted'}>
          {quantity > 0 ? `= ${formatMoney(denomination * quantity)}` : 'Sin billetes'}
        </AppText>
      </View>

      <View style={styles.control}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Quitar un billete de ${denomination}`}
          disabled={quantity === 0}
          hitSlop={6}
          onPress={() => adjust(-1)}
          style={[styles.button, quantity === 0 && styles.disabled]}
        >
          <Minus size={20} color={colors.text} strokeWidth={2} />
        </Pressable>

        <BottomSheetTextInput
          accessibilityLabel={`Cantidad de billetes de ${denomination}`}
          value={quantity === 0 ? '' : String(quantity)}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          maxLength={String(MAX_BILL_COUNT).length}
          selectTextOnFocus
          selectionColor={colors.primary}
          onChangeText={(text) => onSet(denomination, Number(text.replace(/\D/g, '')) || 0)}
          style={styles.input}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Agregar un billete de ${denomination}`}
          hitSlop={6}
          onPress={() => adjust(1)}
          style={styles.button}
        >
          <Plus size={20} color={colors.text} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}