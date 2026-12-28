import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { AppProviders } from '@/providers/AppProviders';
import { BootErrorScreen } from '@/providers/BootErrorScreen';
import { useAppBootstrap } from '@/providers/useAppBootstrap';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Con fondo oscuro, los iconos de la barra de estado (hora, batería) van claros. */
function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

function ThemedStack() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}

export default function RootLayout() {
  const boot = useAppBootstrap();

  if (boot.status === 'loading') {
    return null;
  }

  if (boot.status === 'error') {
    return (
      <AppProviders>
        <ThemedStatusBar />
        <BootErrorScreen error={boot.error} />
      </AppProviders>
    );
  }

  return (
    <AppProviders>
      <ThemedStatusBar />
      <ThemedStack />
    </AppProviders>
  );
}