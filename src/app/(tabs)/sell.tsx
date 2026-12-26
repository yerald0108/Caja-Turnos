import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SellContent } from '@/features/sales/components/SellContent';
import { ShiftGate } from '@/features/shift/components/ShiftGate';

export default function SellScreen() {
  return (
    <Screen>
      <ScreenHeader title="Vender" />
      <ShiftGate>{(shift) => <SellContent shift={shift} />}</ShiftGate>
    </Screen>
  );
}