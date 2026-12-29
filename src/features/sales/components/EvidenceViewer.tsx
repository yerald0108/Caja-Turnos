import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { radius, spacing } from '@/theme';

export type ViewerPhoto = {
  uri: string;
  /** Texto bajo la foto, por ejemplo "Venta #4 · 3:10 pm · 150 CUP". */
  caption?: string;
};

type Props = {
  photos: readonly ViewerPhoto[];
  /** Posición de la foto abierta, o null si el visor está cerrado. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

const WHITE = '#FFFFFF';

/**
 * Muestra fotos a pantalla completa para poder leer el mensaje.
 * Con varias fotos, las flechas pasan de una a otra sin cerrar el visor.
 * Tocar fuera de los botones lo cierra.
 */
export function EvidenceViewer({ photos, index, onIndexChange, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const photo = index === null ? undefined : photos[index];
  const total = photos.length;
  const several = total > 1 && index !== null;

  return (
    <Modal
      visible={photo !== undefined}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        {photo ? (
          <Image
            key={photo.uri}
            source={{ uri: photo.uri }}
            contentFit="contain"
            accessibilityLabel="Evidencia de la transferencia"
            style={styles.image}
          />
        ) : null}
        <Pressable accessibilityLabel="Cerrar" style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={[styles.top, { top: insets.top + spacing.md }]}>
          {several ? (
            <View style={styles.counter}>
              <AppText variant="label" style={styles.white}>
                {`${index + 1} de ${total}`}
              </AppText>
            </View>
          ) : (
            <View />
          )}
          <IconButton icon={X} accessibilityLabel="Cerrar" onPress={onClose} />
        </View>

        {several ? (
          <>
            <View style={[styles.side, styles.left]}>
              <IconButton
                icon={ChevronLeft}
                size={52}
                accessibilityLabel="Foto anterior"
                disabled={index === 0}
                onPress={() => onIndexChange(index - 1)}
              />
            </View>
            <View style={[styles.side, styles.right]}>
              <IconButton
                icon={ChevronRight}
                size={52}
                accessibilityLabel="Foto siguiente"
                disabled={index === total - 1}
                onPress={() => onIndexChange(index + 1)}
              />
            </View>
          </>
        ) : null}

        {photo?.caption ? (
          <View style={[styles.bottom, { bottom: insets.bottom + spacing.xl }]}>
            <AppText variant="bodyStrong" style={styles.white}>
              {photo.caption}
            </AppText>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.94)', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  top: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  counter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    pointerEvents: 'none',
  },
  side: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  left: { left: spacing.md },
  right: { right: spacing.md },
  bottom: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  white: { color: WHITE },
});