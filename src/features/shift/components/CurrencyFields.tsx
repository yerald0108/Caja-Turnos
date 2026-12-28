import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { TextField } from '@/components/ui/TextField';
import type { ForeignCashResult } from '@/domain/shift-close';
import { formatCurrency, formatMoney } from '@/lib/format';
import { spacing } from '@/theme';

type Props = {
  /** Nombre de la moneda: "Dólares". */
  title: string;
  /** Código de la moneda: "USD". */
  code: string;
  amountText: string;
  rateText: string;
  onAmountChange: (text: string) => void;
  onRateChange: (text: string) => void;
  result: ForeignCashResult;
};

export function CurrencyFields({
  title,
  code,
  amountText,
  rateText,
  onAmountChange,
  onRateChange,
  result,
}: Props) {
  const amountError =
    !result.ok && result.field === 'amount' ? 'Escribe una cantidad entera' : undefined;
  const rateError = !result.ok && result.field === 'rate'
    ? result.reason === 'missing-rate'
      ? 'Escribe la tasa de hoy'
      : 'Escribe una tasa entera'
    : undefined;

  return (
    <View style={styles.wrap}>
      <AppText variant="label" tone="secondary">
        {`${title} (${code})`}
      </AppText>

      <View style={styles.row}>
        <View style={styles.flex}>
          <TextField
            inSheet
            placeholder="0"
            value={amountText}
            onChangeText={onAmountChange}
            error={amountError}
            keyboardType="number-pad"
            suffix={code}
          />
        </View>
        <View style={styles.flex}>
          <TextField
            inSheet
            placeholder="Tasa"
            value={rateText}
            onChangeText={onRateChange}
            error={rateError}
            keyboardType="number-pad"
            suffix="CUP"
          />
        </View>
      </View>

      {result.ok && result.value.amount > 0 ? (
        <AppText variant="caption" tone="secondary">
          {`${formatMoney(result.value.amount)} ${code} × ${formatMoney(result.value.rate)} = ${formatCurrency(result.value.cupValue)}`}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});