import { Image } from 'expo-image';
import { QrCode } from 'lucide-react-native';
import { useEffect, useState, type RefObject } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AppSheet, type AppSheetHandle } from '@/components/sheet/AppSheet';
import { AppText } from '@/components/ui/AppText';
import { getQrImageUri } from '@/services/qr-image.service';
import { colors, radius, spacing } from '@/theme';

type Props = { sheetRef: RefObject<AppSheetHandle | null> };

type QrState = { status: 'loading' } | { status: 'ready'; uri: string | null };

export function QrSheet({ sheetRef }: Props) {
  return (
    <AppSheet ref={sheetRef} title="Pago por transferencia">
      <QrContent />
    </AppSheet>
  );
}

function QrContent() {
  const [state, setState] = useState<QrState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    getQrImageUri()
      .then((uri) => {
        if (!cancelled) {
          setState({ status: 'ready', uri });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'ready', uri: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!state.uri) {
    return (
      <View style={styles.center}>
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
    );
  }

  return (
    <Image
      source={{ uri: state.uri }}
      contentFit="contain"
      accessibilityLabel="Código QR para la transferencia"
      style={styles.image}
    />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  centerText: { textAlign: 'center' },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: '100%', aspectRatio: 1, backgroundColor: colors.surface, borderRadius: radius.lg },
});