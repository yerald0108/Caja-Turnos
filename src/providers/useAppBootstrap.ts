import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { initDatabase } from '@/db/migrate';
import { fontAssets } from '@/theme/fonts';
import { useSettingsStore } from '@/features/settings/store/settings.store';

export type BootState =
  | { status: 'loading' }
  | { status: 'ready' }
  | { status: 'error'; error: Error };

export function useAppBootstrap(): BootState {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    initDatabase()
      .then(() => useSettingsStore.getState().load())
      .then(() => {
        if (!cancelled) {
          setDbReady(true);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDbError(error instanceof Error ? error : new Error(String(error)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const fontsDone = fontsLoaded || fontError !== null;
  const finished = fontsDone && (dbReady || dbError !== null);

  useEffect(() => {
    if (finished) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [finished]);

  if (!finished) {
    return { status: 'loading' };
  }
  if (dbError) {
    return { status: 'error', error: dbError };
  }
  return { status: 'ready' };
}