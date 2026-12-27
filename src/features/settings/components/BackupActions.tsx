import { Download, History, Upload } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ValueRow } from '@/components/ui/ValueRow';
import { useCartStore } from '@/features/sales/store/cart.store';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { useShiftStore } from '@/features/shift/store/shift.store';
import { formatDateTime } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import {
  exportBackup,
  importBackup,
  latestAutoBackupTime,
  loadLastBackupAt,
  pickBackup,
  shareLatestAutoBackup,
  type BackupInspection,
} from '@/services/backup.service';
import { spacing } from '@/theme';

type Busy = 'export' | 'import' | 'previous' | null;

type Props = {
  /** Se llama cuando termina una importación, para que el resto de Ajustes se vuelva a leer. */
  onImported: () => void;
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Intenta de nuevo.';
}

function confirmReplace(inspection: BackupInspection): Promise<boolean> {
  return confirmDialog({
    title: 'Importar respaldo',
    message:
      `Archivo: ${inspection.fileName}\n` +
      `Trae ${inspection.products} productos, ${inspection.sales} ventas y ${inspection.shifts} turnos.\n\n` +
      'Se reemplazarán TODOS los datos de este teléfono por los del respaldo. ' +
      'Antes se guardará una copia automática de lo que hay ahora.',
    confirmLabel: 'Reemplazar datos',
    tone: 'danger',
  });
}

export function BackupActions({ onImported }: Props) {
  const [busy, setBusy] = useState<Busy>(null);
  const [lastBackupAt, setLastBackupAt] = useState<number | null>(null);
  const [autoBackupAt, setAutoBackupAt] = useState<number | null>(null);
  /** Cambia cuando hay que volver a leer las fechas. */
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      loadLastBackupAt().catch(() => null),
      Promise.resolve().then(() => latestAutoBackupTime()),
    ])
      .then(([last, auto]) => {
        if (!cancelled) {
          setLastBackupAt(last);
          setAutoBackupAt(auto);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [version]);

  const refresh = () => setVersion((value) => value + 1);

  const doExport = async () => {
    setBusy('export');
    try {
      await exportBackup();
      haptics.success();
      toast.success('Respaldo exportado', 'Guárdalo en un lugar seguro.');
      refresh();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo exportar el respaldo',
        message: messageOf(error),
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };

  const doImport = async () => {
    setBusy('import');
    try {
      const inspection = await pickBackup();
      if (!inspection) {
        return;
      }
      if (!(await confirmReplace(inspection))) {
        return;
      }

      await importBackup(inspection);

      // Lo que estaba en memoria ya no corresponde a los datos nuevos.
      await Promise.all([
        useShiftStore.getState().load(),
        useCartStore.getState().reset(),
        useSettingsStore.getState().load(),
      ]);
      haptics.success();
      refresh();
      onImported();
      toast.success('Respaldo importado', 'Se guardó una copia automática de los datos anteriores.');
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo importar el respaldo',
        message: messageOf(error),
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };

  const sharePrevious = async () => {
    setBusy('previous');
    try {
      await shareLatestAutoBackup();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo compartir la copia',
        message: messageOf(error),
        tone: 'danger',
      });
    } finally {
      setBusy(null);
    }
  };

  const disabled = busy !== null;

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Respaldo de datos</AppText>
        <AppText tone="secondary">
          Guarda todos tus datos en un archivo y envíalo por Zapya, Bluetooth, cable o cualquier app.
          No necesita internet.
        </AppText>
      </View>

      {lastBackupAt === null ? (
        <Badge label="Aún no has exportado un respaldo" tone="warning" />
      ) : (
        <ValueRow label="Último respaldo exportado" value={formatDateTime(lastBackupAt)} />
      )}

      <Button
        label="Exportar respaldo"
        icon={Upload}
        loading={busy === 'export'}
        disabled={disabled && busy !== 'export'}
        onPress={() => {
          void doExport();
        }}
      />
      <Button
        label="Importar respaldo"
        icon={Download}
        variant="secondary"
        loading={busy === 'import'}
        disabled={disabled && busy !== 'import'}
        onPress={() => {
          void doImport();
        }}
      />

      {autoBackupAt !== null ? (
        <View style={styles.previous}>
          <AppText variant="caption" tone="muted">
            {`Copia automática antes de la última importación: ${formatDateTime(autoBackupAt)}`}
          </AppText>
          <Button
            label="Compartir copia anterior"
            icon={History}
            variant="ghost"
            size="md"
            loading={busy === 'previous'}
            disabled={disabled && busy !== 'previous'}
            onPress={() => {
              void sharePrevious();
            }}
          />
        </View>
      ) : null}

      <View style={styles.steps}>
        <AppText variant="label" tone="secondary">
          Para pasar tus datos a otro teléfono
        </AppText>
        <AppText variant="caption" tone="muted">
          1. Aquí toca Exportar respaldo y envía el archivo por Zapya, Bluetooth o cable.
        </AppText>
        <AppText variant="caption" tone="muted">
          2. En el otro teléfono instala la app, abre Ajustes, toca Importar respaldo y elige el archivo.
        </AppText>
        <AppText variant="caption" tone="muted">
          Usa un solo teléfono a la vez para vender: el respaldo copia los datos, no los sincroniza.
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  previous: { gap: spacing.xs },
  steps: { gap: spacing.xs },
});