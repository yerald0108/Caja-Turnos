import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { Copy, QrCode } from 'lucide-react-native';
import { useEffect, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { buildCopyText, formatCardInput } from '@/domain/transfer-details';
import { formatCurrency } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import { getQrImageUri } from '@/services/qr-image.service';
import { loadTransferDetails, type TransferDetails } from '@/services/settings.service';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

type Props = {
  sheetRef: RefObject<AppSheetHandle | null>;
  /** Monto que debe transferir el cliente. Si se pasa, se muestra arriba. */
  amount?: number;
  /** Texto del botón de confirmar. Solo aparece si se pasa `onConfirm`. */
  confirmLabel?: string;
  confirming?: boolean;
  onConfirm?: () => void;
  onDismiss?: () => void;
};

type Loaded =
  | { status: 'loading' }
  | { status: 'ready'; qrUri: string | null; details: TransferDetails };

const useStyles = makeStyles(({ colors }) => ({
  fill: { flex: 1, gap: spacing.md },
  scroll: { gap: spacing.lg, paddingBottom: spacing.lg },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  amountBox: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  // El QR siempre va sobre blanco, también en modo oscuro, para que la cámara lo lea bien.
  image: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
  },
  noQr: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  centerText: { textAlign: 'center' },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  line: { gap: spacing.xs },
}));

export function QrSheet({
  sheetRef,
  amount,
  confirmLabel = 'Confirmar',
  confirming = false,
  onConfirm,
  onDismiss,
}: Props) {
  return (
    <AppSheet
      ref={sheetRef}
      title="Pago por transferencia"
      snapPoints={['92%']}
      scrollable
      stackBehavior="push"
      onDismiss={onDismiss}
    >
      <QrContent
        amount={amount}
        confirmLabel={confirmLabel}
        confirming={confirming}
        onConfirm={onConfirm}
      />
    </AppSheet>
  );
}

type ContentProps = Pick<Props, 'amount' | 'confirmLabel' | 'confirming' | 'onConfirm'>;

function QrContent({ amount, confirmLabel, confirming, onConfirm }: ContentProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [state, setState] = useState<Loaded>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    Promise.all([getQrImageUri(), loadTransferDetails()])
      .then(([qrUri, details]) => {
        if (!cancelled) {
          setState({ status: 'ready', qrUri, details });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'ready', qrUri: null, details: { card: '', phone: '' } });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <View style={styles.centered}>
        <Spinner />
      </View>
    );
  }

  const { qrUri, details } = state;
  const copyText = buildCopyText(details.card, details.phone);

  const copy = async () => {
    if (!copyText) {
      return;
    }
    try {
      await Clipboard.setStringAsync(copyText);
      haptics.success();
      toast.success('Datos copiados');
    } catch {
      haptics.error();
      toast.error('No se pudieron copiar los datos');
    }
  };

  return (
    <View style={styles.fill}>
      <BottomSheetScrollView
        style={styles.fill}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {amount !== undefined ? (
          <View style={styles.amountBox}>
            <AppText variant="label" tone="secondary">
              El cliente debe transferir
            </AppText>
            <AppText variant="display">{formatCurrency(amount)}</AppText>
          </View>
        ) : null}

        {qrUri ? (
          <Image
            source={{ uri: qrUri }}
            contentFit="contain"
            accessibilityLabel="Código QR para la transferencia"
            style={styles.image}
          />
        ) : (
          <View style={styles.noQr}>
            <View style={styles.iconWrap}>
              <QrCode size={32} color={colors.textSecondary} strokeWidth={1.5} />
            </View>
            <AppText variant="heading" style={styles.centerText}>
              Aún no hay un código QR
            </AppText>
            <AppText tone="secondary" style={styles.centerText}>
              Podrás elegir la foto del QR en Ajustes.
            </AppText>
          </View>
        )}

        {copyText ? (
          <View style={styles.details}>
            {details.card !== '' ? (
              <DetailLine label="Tarjeta" value={formatCardInput(details.card)} />
            ) : null}
            {details.phone !== '' ? (
              <DetailLine label="Confirmar al teléfono" value={details.phone} />
            ) : null}
            <Button
              label="Copiar datos"
              icon={Copy}
              variant="secondary"
              size="md"
              onPress={() => {
                void copy();
              }}
            />
          </View>
        ) : null}
      </BottomSheetScrollView>

      {onConfirm ? (
        <Button label={confirmLabel ?? 'Confirmar'} loading={confirming} onPress={onConfirm} />
      ) : null}
    </View>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  const styles = useStyles();

  return (
    <View style={styles.line}>
      <AppText variant="caption" tone="secondary">
        {label}
      </AppText>
      <AppText variant="title">{value}</AppText>
    </View>
  );
}