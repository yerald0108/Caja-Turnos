import { Clock } from 'lucide-react-native';
import { useRef } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { OpenShiftSheet } from './OpenShiftSheet';

/** Se muestra cuando no hay un turno abierto. Incluye la hoja para abrirlo. */
export function NoShiftState() {
  const sheetRef = useRef<AppSheetHandle>(null);

  return (
    <>
      <EmptyState
        icon={Clock}
        title="No hay un turno abierto"
        description="Abre un turno con el efectivo que hay en la caja para empezar a vender."
        actionLabel="Abrir turno"
        onAction={() => sheetRef.current?.present()}
      />
      <OpenShiftSheet sheetRef={sheetRef} />
    </>
  );
}