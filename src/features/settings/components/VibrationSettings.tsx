import { toast } from '@/components/toast/toast';
import { Card } from '@/components/ui/Card';
import { ToggleRow } from '@/components/ui/ToggleRow';
import { useSettingsStore } from '@/features/settings/store/settings.store';
import { haptics } from '@/lib/haptics';

export function VibrationSettings() {
  const enabled = useSettingsStore((state) => state.vibrationEnabled);
  const setEnabled = useSettingsStore((state) => state.setVibrationEnabled);

  return (
    <Card>
      <ToggleRow
        label="Vibración"
        description="Una vibración suave al tocar botones, cobrar y confirmar acciones."
        value={enabled}
        onValueChange={(value) => {
          setEnabled(value)
            .then(() => {
              if (value) {
                haptics.tap();
                toast.success('Vibración activada');
              } else {
                toast.info('Vibración desactivada');
              }
            })
            .catch(() => toast.error('No se pudo guardar el ajuste', 'Intenta de nuevo.'));
        }}
      />
    </Card>
  );
}