import { Camera, ImagePlus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { notifyDialog } from '@/components/dialog/dialog';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { haptics } from '@/lib/haptics';
import { PRODUCT_PHOTO_OPTIONS, takePhoto, type PhotoSource } from '@/services/photo.service';
import { radius, spacing } from '@/theme';
import { ProductPhoto } from './ProductPhoto';

type Props = {
  /** Foto actual como "data URI". Vacío si no hay. */
  value: string;
  name: string;
  onChange: (uri: string) => void;
};

export function ProductPhotoField({ value, name, onChange }: Props) {
  const [busy, setBusy] = useState<PhotoSource | null>(null);

  const pick = async (source: PhotoSource) => {
    setBusy(source);
    try {
      const uri = await takePhoto(source, PRODUCT_PHOTO_OPTIONS);
      if (uri) {
        onChange(uri);
        haptics.success();
      }
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo agregar la foto',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };

  const hasPhoto = value !== '';

  return (
    <View style={styles.wrap}>
      <View style={styles.texts}>
        <AppText variant="heading">Foto del producto</AppText>
        <AppText tone="secondary">Opcional. Se verá en Vender y en Inventario.</AppText>
      </View>

      <ProductPhoto uri={hasPhoto ? value : null} name={name} style={styles.preview} />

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
          label="Galería"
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

      {hasPhoto ? (
        <Button
          label="Quitar foto"
          icon={Trash2}
          variant="ghost"
          size="md"
          onPress={() => onChange('')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});