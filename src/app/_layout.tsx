import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { AppProviders } from '@/providers/AppProviders';
import { BootErrorScreen } from '@/providers/BootErrorScreen';
import { useAppBootstrap } from '@/providers/useAppBootstrap';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const boot = useAppBootstrap();

  if (boot.status === 'loading') {
    return null;
  }

  if (boot.status === 'error') {
    return (
      <AppProviders>
        <StatusBar style="dark" />
        <BootErrorScreen error={boot.error} />
      </AppProviders>
    );
  }

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </AppProviders>
  );
}