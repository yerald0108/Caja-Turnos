import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AboutCard } from '@/features/settings/components/AboutCard';
import { BackupActions } from '@/features/settings/components/BackupActions';
import { QrSettings } from '@/features/settings/components/QrSettings';
import { StockPolicySettings } from '@/features/settings/components/StockPolicySettings';
import { ThemeSettings } from '@/features/settings/components/ThemeSettings';
import { VibrationSettings } from '@/features/settings/components/VibrationSettings';

export default function SettingsScreen() {
  const router = useRouter();
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Screen scroll edges={['top', 'bottom']}>
      <ScreenHeader title="Ajustes" onBack={() => router.back()} />
      <ThemeSettings />
      <QrSettings refreshKey={refreshKey} />
      <StockPolicySettings />
      <VibrationSettings />
      <BackupActions onImported={() => setRefreshKey((key) => key + 1)} />
      <AboutCard refreshKey={refreshKey} />
    </Screen>
  );
}