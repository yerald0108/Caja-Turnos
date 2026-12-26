import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { ValueRow } from '@/components/ui/ValueRow';
import { APP_NAME } from '@/constants/app';
import { getSchemaVersion } from '@/services/settings.service';
import { spacing } from '@/theme';

type Props = { refreshKey: number };

export function AboutCard({ refreshKey }: Props) {
  const [schemaVersion, setSchemaVersion] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    getSchemaVersion()
      .then((version) => {
        if (!cancelled) {
          setSchemaVersion(version);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <Card style={styles.card}>
      <AppText variant="heading">Acerca de</AppText>
      <ValueRow label="Aplicación" value={APP_NAME} />
      <ValueRow label="Versión" value={Constants.expoConfig?.version ?? '-'} />
      <ValueRow
        label="Base de datos"
        value={schemaVersion === null ? '-' : `Versión ${schemaVersion}`}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});