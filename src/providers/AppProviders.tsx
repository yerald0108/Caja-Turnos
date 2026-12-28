import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '@/components/dialog/DialogHost';
import { ToastHost } from '@/components/toast/ToastHost';
import { ShiftClosedHost } from '@/features/shift/components/ShiftClosedHost';
import { colors } from '@/theme';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          {children}
          <ShiftClosedHost />
        </BottomSheetModalProvider>
        <ToastHost />
        <DialogHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}