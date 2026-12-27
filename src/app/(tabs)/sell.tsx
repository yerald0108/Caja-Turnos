import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { IconButton } from '@/components/ui/IconButton';
import { SellContent } from '@/features/sales/components/SellContent';
import { ShiftGate } from '@/features/shift/components/ShiftGate';

export default function SellScreen() {
  const router = useRouter();

  return (
    <Screen>
      <ScreenHeader
        title="Vender"
        right={
          <IconButton
            icon={Settings}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Ajustes"
          />
        }
      />
      <ShiftGate>{(shift) => <SellContent shift={shift} />}</ShiftGate>
    </Screen>
  );
}