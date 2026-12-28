import { Image } from 'expo-image';
import { Camera } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import type { TransferEvidenceEntry } from '@/domain/models/evidence';
import { EvidenceViewer } from '@/features/sales/components/EvidenceViewer';
import { formatTime } from '@/lib/date';
import { formatCurrency } from '@/lib/format';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

type Props = { entries: readonly TransferEvidenceEntry[] };

const CARD_WIDTH = 148;

const useStyles = makeStyles(({ colors }) => ({
  wrap: { marginHorizontal: -spacing.xl },
  list: { gap: spacing.md, paddingHorizontal: spacing.xl },
  card: {
    width: CARD_WIDTH,
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  photo: { width: '100%', height: CARD_WIDTH - spacing.sm * 2, borderRadius: radius.md },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
  },
  texts: { gap: spacing.xs, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
}));

/** Las fotos de evidencia de las transferencias del turno, para repasarlas antes de cerrar. */
export function TransferEvidenceCarousel({ entries }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [viewing, setViewing] = useState<string | null>(null);

  if (entries.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <FlatList
        horizontal
        data={entries}
        keyExtractor={(entry) => entry.saleId}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.photoUri ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver la evidencia de la venta ${item.number}`}
                onPress={() => setViewing(item.photoUri)}
              >
                <Image source={{ uri: item.photoUri }} contentFit="cover" style={styles.photo} />
              </Pressable>
            ) : (
              <View style={[styles.photo, styles.empty]}>
                <Camera size={28} color={colors.textMuted} strokeWidth={1.5} />
                <AppText variant="caption" tone="muted">
                  Sin evidencia
                </AppText>
              </View>
            )}
            <View style={styles.texts}>
              <AppText variant="bodyStrong">{`Venta #${item.number}`}</AppText>
              <AppText variant="caption" tone="secondary">
                {`${formatTime(item.createdAt)} · ${formatCurrency(item.total)}`}
              </AppText>
            </View>
          </View>
        )}
      />

      <EvidenceViewer uri={viewing} visible={viewing !== null} onClose={() => setViewing(null)} />
    </View>
  );
}