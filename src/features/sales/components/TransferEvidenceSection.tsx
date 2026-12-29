import { Image } from 'expo-image';
import { Camera, ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { notifyDialog } from '@/components/dialog/dialog';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { haptics } from '@/lib/haptics';
import { saveTransferEvidence } from '@/services/evidence.service';
import { EVIDENCE_PHOTO_OPTIONS, takePhoto, type PhotoSource } from '@/services/photo.service';
import { radius, spacing, useTheme } from '@/theme';
import { EvidenceViewer } from './EvidenceViewer';

type Props = {
  saleId: string;
  /** Evidencia que la venta ya tiene guardada. */
  initialUri: string | null;
  /** Si es false solo se puede ver (turno cerrado o venta anulada). */
  editable?: boolean;
  /** Se llama después de guardar una foto nueva. */
  onChanged?: () => void;
};

export function TransferEvidenceSection({ saleId, initialUri, editable = true, onChanged }: Props) {
  const { colors } = useTheme();
  /** Foto guardada desde esta pantalla. Mientras sea undefined se usa la que viene del padre. */
  const [saved, setSaved] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [viewing, setViewing] = useState(false);

  const uri = saved ?? initialUri;

  const pick = async (source: PhotoSource) => {
    setBusy(source);
    try {
      const photo = await takePhoto(source, EVIDENCE_PHOTO_OPTIONS);
      if (!photo) {
        return;
      }
      await saveTransferEvidence(saleId, photo);
      setSaved(photo);
      haptics.success();
      toast.success('Evidencia guardada');
      onChanged?.();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo guardar la evidencia',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.texts}>
        <AppText variant="heading">Evidencia de la transferencia</AppText>
        <AppText variant="caption" tone="secondary">
          {editable
            ? 'Foto del mensaje del cliente. Es opcional.'
            : uri
              ? 'Foto del mensaje del cliente.'
              : 'Esta venta no tiene evidencia.'}
        </AppText>
      </View>

      {uri ? (
        <View style={styles.previewBox}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ver la evidencia a pantalla completa"
            onPress={() => setViewing(true)}
          >
            <Image
              source={{ uri }}
              contentFit="cover"
              style={[styles.preview, { backgroundColor: colors.surfaceMuted }]}
            />
          </Pressable>
          <Badge label="Evidencia guardada · toca para ampliar" tone="success" />
        </View>
      ) : null}

      {editable ? (
        <View style={styles.row}>
          <Button
            label="Tomar foto"
            icon={Camera}
            variant="secondary"
            size="md"
            fullWidth={false}
            style={styles.flex}
            loading={busy === 'camera'}
            disabled={busy === 'library'}
            onPress={() => {
              void pick('camera');
            }}
          />
          <Button
            label="Elegir foto"
            icon={ImagePlus}
            variant="secondary"
            size="md"
            fullWidth={false}
            style={styles.flex}
            loading={busy === 'library'}
            disabled={busy === 'camera'}
            onPress={() => {
              void pick('library');
            }}
          />
        </View>
      ) : null}

      <EvidenceViewer
        photos={uri ? [{ uri }] : []}
        index={viewing && uri ? 0 : null}
        onIndexChange={() => undefined}
        onClose={() => setViewing(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: spacing.md },
  texts: { gap: spacing.xs },
  previewBox: { gap: spacing.sm, alignItems: 'flex-start' },
  preview: {
    width: 120,
    height: 120,
    borderRadius: radius.lg,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});