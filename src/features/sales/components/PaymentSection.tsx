import { QrCode } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { TextField } from '@/components/ui/TextField';
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
} from '@/constants/payment-methods';
import { calculateChange, suggestCashAmounts, type ChangeResult } from '@/domain/change';
import { parseCashReceived } from '@/features/sales/cart';
import { formatCurrency, formatMoney } from '@/lib/format';
import { radius, spacing, useTheme } from '@/theme';

type Props = {
  total: number;
  method: PaymentMethod;
  cashText: string;
  onMethodChange: (method: PaymentMethod) => void;
  onCashTextChange: (text: string) => void;
  onShowQr: () => void;
};

export function PaymentSection({
  total,
  method,
  cashText,
  onMethodChange,
  onCashTextChange,
  onShowQr,
}: Props) {
  const received = parseCashReceived(cashText);
  const change = received === null ? null : calculateChange(total, received);

  return (
    <View style={styles.section}>
      <AppText variant="heading">Forma de pago</AppText>

      <View style={styles.wrap}>
        {PAYMENT_METHODS.map((item) => (
          <Chip
            key={item}
            label={PAYMENT_METHOD_LABELS[item]}
            selected={method === item}
            onPress={() => onMethodChange(item)}
          />
        ))}
      </View>

      {method === 'cash' ? (
        <>
          <View style={styles.wrap}>
            {suggestCashAmounts(total).map((amount) => (
              <Chip
                key={amount}
                label={amount === total ? 'Justo' : formatMoney(amount)}
                selected={received === amount}
                onPress={() => onCashTextChange(String(amount))}
              />
            ))}
          </View>

          <TextField
            inSheet
            label="Paga con"
            placeholder="0"
            value={cashText}
            onChangeText={onCashTextChange}
            keyboardType="number-pad"
            suffix="CUP"
          />

          {change ? <ChangeBox result={change} /> : null}
        </>
      ) : (
        <View style={styles.transfer}>
          <AppText tone="secondary">
            Muestra el código QR al cliente y confirma cuando reciba la transferencia.
          </AppText>
          <Button label="Mostrar código QR" icon={QrCode} variant="secondary" size="md" onPress={onShowQr} />
        </View>
      )}
    </View>
  );
}

function ChangeBox({ result }: { result: ChangeResult }) {
  const { colors } = useTheme();
  const ok = result.ok;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.box, { backgroundColor: ok ? colors.successSoft : colors.dangerSoft }]}
    >
      <AppText variant="bodyStrong" tone={ok ? 'success' : 'danger'}>
        {ok ? 'Vuelto' : 'Faltan'}
      </AppText>
      <AppText variant="title" tone={ok ? 'success' : 'danger'}>
        {formatCurrency(ok ? result.change : result.missing)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  transfer: { gap: spacing.md },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderRadius: radius.md,
  },
});