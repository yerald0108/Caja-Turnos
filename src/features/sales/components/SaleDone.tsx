import { CircleCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/format';
import type { CompletedSale } from '@/services/sale.service';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { TransferEvidenceSection } from './TransferEvidenceSection';

type Props = {
  sale: CompletedSale;
  onClose: () => void;
  /** Ocupa todo el alto de la hoja y centra el contenido. Úsalo en hojas de altura fija. */
  fillHeight?: boolean;
};

const useStyles = makeStyles(({ colors }) => ({
  fill: { flex: 1, gap: spacing.md },
  compact: { gap: spacing.lg },
  body: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  bodyFill: { flex: 1, justifyContent: 'center' },
  icon: {
    width: 84,
    height: 84,
    borderRadius: radius.pill,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  changeBox: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xl,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.successSoft,
  },
}));

export function SaleDone({ sale, onClose, fillHeight = false }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={fillHeight ? styles.fill : styles.compact}>
      <View style={[styles.body, fillHeight && styles.bodyFill]}>
        <View style={styles.icon}>
          <CircleCheck size={40} color={colors.success} strokeWidth={1.75} />
        </View>
        <AppText variant="title">{`Venta #${sale.number} cobrada`}</AppText>
        <AppText variant="price" tone="secondary">
          {formatCurrency(sale.total)}
        </AppText>
        {sale.replacedNumber !== null ? (
          <AppText variant="caption" tone="muted">
            {`Reemplaza la venta #${sale.replacedNumber}, que quedó anulada`}
          </AppText>
        ) : null}

        {sale.change !== null ? (
          <View style={styles.changeBox}>
            <AppText variant="bodyStrong" tone="success">
              {sale.change > 0 ? 'Entrega de vuelto' : 'Sin vuelto'}
            </AppText>
            {sale.change > 0 ? (
              <AppText variant="display" tone="success">
                {formatCurrency(sale.change)}
              </AppText>
            ) : null}
          </View>
        ) : (
          <>
            <AppText tone="secondary">Pago por transferencia</AppText>
            <TransferEvidenceSection saleId={sale.saleId} initialUri={null} />
          </>
        )}
      </View>

      <Button label="Listo" onPress={onClose} />
    </View>
  );
}