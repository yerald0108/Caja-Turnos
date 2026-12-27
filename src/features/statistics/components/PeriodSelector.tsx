import { StyleSheet, View } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { spacing } from '@/theme';
import { PERIODS } from '../constants';

type Props = {
  value: number;
  onChange: (days: number) => void;
};

export function PeriodSelector({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {PERIODS.map((period) => (
        <Chip
          key={period.days}
          label={period.label}
          selected={value === period.days}
          onPress={() => onChange(period.days)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
});