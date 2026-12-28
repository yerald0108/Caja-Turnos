import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '@/components/dialog/DialogHost';
import { ToastHost } from '@/components/toast/ToastHost';
import { ShiftClosedHost } from '@/features/shift/components/ShiftClosedHost';
import { ThemeProvider, useTheme } from '@/theme';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AppRoot>{children}</AppRoot>
    </ThemeProvider>
  );
}

function AppRoot({ children }: { children: ReactNode }) {
  const { colors } = useTheme();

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