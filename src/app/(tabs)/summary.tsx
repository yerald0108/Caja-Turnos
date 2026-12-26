import { useRouter } from 'expo-router';
import { History } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { IconButton } from '@/components/ui/IconButton';
import { ShiftGate } from '@/features/shift/components/ShiftGate';
import { ShiftPanel } from '@/features/shift/components/ShiftPanel';
import { spacing } from '@/theme';

export default function SummaryScreen() {
  const router = useRouter();

  return (
    <Screen>
      <ScreenHeader
        eyebrow="Turno actual"
        title="Resumen"
        right={
          <IconButton
            icon={History}
            onPress={() => router.push('/shifts')}
            accessibilityLabel="Historial de turnos"
          />
        }
      />
      <ShiftGate>
        {(shift) => (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <ShiftPanel shift={shift} />
          </ScrollView>
        )}
      </ShiftGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
});