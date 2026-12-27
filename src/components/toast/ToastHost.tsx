import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/theme';
import { ToastCard } from './ToastCard';
import { useToastStore } from './toast.store';

/** Capa que muestra el aviso actual. Va una sola vez, al final de los proveedores de la app. */
export function ToastHost() {
  const current = useToastStore((state) => state.current);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.host, { paddingTop: insets.top + spacing.sm }]}>
      {current ? <ToastCard key={current.id} toast={current} onClose={dismiss} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 1000,
    // Solo el aviso recibe toques; todo lo demás sigue funcionando debajo.
    pointerEvents: 'box-none',
  },
});