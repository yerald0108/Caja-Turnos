import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui/IconButton';
import { spacing } from '@/theme';

type Props = {
  uri: string | null;
  visible: boolean;
  onClose: () => void;
};

/** Muestra una foto a pantalla completa para poder leer el mensaje. Se cierra tocando en cualquier parte. */
export function EvidenceViewer({ uri, visible, onClose }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible && uri !== null}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        {uri ? (
          <Image
            source={{ uri }}
            contentFit="contain"
            accessibilityLabel="Evidencia de la transferencia"
            style={styles.image}
          />
        ) : null}
        <Pressable accessibilityLabel="Cerrar" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.close, { top: insets.top + spacing.md }]}>
          <IconButton icon={X} accessibilityLabel="Cerrar" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.94)', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  close: { position: 'absolute', right: spacing.lg },
});