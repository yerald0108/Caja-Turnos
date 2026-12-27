import { Image } from 'expo-image';
import { ImagePlus, QrCode, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { haptics } from '@/lib/haptics';
import { chooseQrImage, clearQrImage, getQrImageUri } from '@/services/qr-image.service';
import { colors, radius, spacing } from '@/theme';
import { toast } from '@/components/toast/toast';

type Props = { refreshKey: number };

export function QrSettings({ refreshKey }: Props) {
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
      Alert.alert(
        'No se pudo cambiar la foto',
        error instanceof Error ? error.message : 'Intenta de nuevo.',
      );
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = () => {
    Alert.alert('Quitar el código QR', 'Ya no se mostrará en los cobros por transferencia.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => {
          clearQrImage()
            .then(() => {
              setUri(null);
              toast.info('Código QR quitado');
            })
            .catch(() => Alert.alert('No se pudo quitar el QR', 'Intenta de nuevo.'));
        },
      },
    ]);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Código QR de transferencia</AppText>
        <AppText tone="secondary">
          Es la imagen que se muestra al cliente cuando paga por transferencia.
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
        label={uri ? 'Cambiar foto' : 'Elegir foto'}
        icon={ImagePlus}
        variant={uri ? 'secondary' : 'primary'}
        loading={busy}
        onPress={() => {
          void choose();
        }}
      />
      {uri ? (
        <Button label="Quitar código QR" icon={Trash2} variant="ghost" size="md" onPress={confirmRemove} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  preview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxxl,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
  },
});