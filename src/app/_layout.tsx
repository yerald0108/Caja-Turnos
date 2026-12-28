import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { AppProviders } from '@/providers/AppProviders';
import { BootErrorScreen } from '@/providers/BootErrorScreen';
import { useAppBootstrap } from '@/providers/useAppBootstrap';
import { colors, isDark } from '@/theme';
import { applyNativeScheme } from '@/theme/appearance';

applyNativeScheme();
SplashScreen.preventAutoHideAsync().catch(() => undefined);
SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);

/** Con fondo oscuro, los iconos de la barra de estado (hora, batería) van claros. */
const STATUS_BAR_STYLE = isDark ? 'light' : 'dark';

export default function RootLayout() {
  const boot = useAppBootstrap();

  if (boot.status === 'loading') {
    return null;
  }

  if (boot.status === 'error') {
    return (
      <AppProviders>
        <StatusBar style={STATUS_BAR_STYLE} />
        <BootErrorScreen error={boot.error} />
      </AppProviders>
    );
  }

  return (
    <AppProviders>
      <StatusBar style={STATUS_BAR_STYLE} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </AppProviders>
  );
}