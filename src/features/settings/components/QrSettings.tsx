import { Image } from 'expo-image';
import { ImagePlus, QrCode, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Divider } from '@/components/ui/Divider';
import { haptics } from '@/lib/haptics';
import { chooseQrImage, clearQrImage, getQrImageUri } from '@/services/qr-image.service';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { TransferDetailsFields } from './TransferDetailsFields';

type Props = { refreshKey: number };

const useStyles = makeStyles(({ colors }) => ({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  preview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: '#FFFFFF',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxxl,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
}));

export function QrSettings({ refreshKey }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [uri, setUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getQrImageUri()
      .then((value) => {
        if (!cancelled) {
          setUri(value);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const choose = async () => {
    setBusy(true);
    try {
      const next = await chooseQrImage();
      if (next) {
        setUri(next);
        haptics.success();
        toast.success('Código QR guardado');
      }
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo cambiar la foto',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = async () => {
    const confirmed = await confirmDialog({
      title: 'Quitar el código QR',
      message: 'Ya no se mostrará en los cobros por transferencia.',
      confirmLabel: 'Quitar',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    try {
      await clearQrImage();
      setUri(null);
      toast.info('Código QR quitado');
    } catch {
      void notifyDialog({
        title: 'No se pudo quitar el QR',
        message: 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Cobro por transferencia</AppText>
        <AppText tone="secondary">
          El QR y los datos que se muestran al cliente cuando paga por transferencia.
        </AppText>
      </View>

      {uri ? (
        <Image
          source={{ uri }}
          contentFit="contain"
          accessibilityLabel="Código QR de transferencia"
          style={styles.preview}
        />
      ) : (
        <View style={styles.placeholder}>
          <QrCode size={36} color={colors.textMuted} strokeWidth={1.5} />
          <AppText tone="muted">Aún no has elegido una foto</AppText>
        </View>
      )}

      <Button
        label={uri ? 'Cambiar foto del QR' : 'Elegir foto del QR'}
        icon={ImagePlus}
        variant={uri ? 'secondary' : 'primary'}
        loading={busy}
        onPress={() => {
          void choose();
        }}
      />
      {uri ? (
        <Button
          label="Quitar código QR"
          icon={Trash2}
          variant="ghost"
          size="md"
          onPress={() => {
            void confirmRemove();
          }}
        />
      ) : null}

      <Divider />

      <TransferDetailsFields refreshKey={refreshKey} />
    </Card>
  );
}