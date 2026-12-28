import { ClipboardList } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { notifyDialog } from '@/components/dialog/dialog';
import type { AppSheetHandle } from '@/components/sheet/AppSheet';
import { toast } from '@/components/toast/toast';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import type { ProductCountKind, ProductCountLine } from '@/domain/models/product-count';
import {
  buildCountLines,
  summarizeCount,
  textsFromLines,
  type CountCandidate,
} from '@/domain/product-count';
import { haptics } from '@/lib/haptics';
import { loadCountCandidates } from '@/services/product-count.service';
import { spacing } from '@/theme';
import { CountStats } from './CountStats';
import { CountSummarySheet } from './CountSummarySheet';
import { ProductCountSheet } from './ProductCountSheet';

type Props = {
  kind: ProductCountKind;
  /** Turno al que pertenece el conteo. Es null al abrir un turno, porque todavía no existe. */
  shiftId: string | null;
  /** Conteo ya confirmado, o null si todavía no se hizo. */
  value: readonly ProductCountLine[] | null;
  onChange: (lines: readonly ProductCountLine[] | null) => void;
};

export function ProductCountFlow({ kind, shiftId, value, onChange }: Props) {
  const countSheet = useRef<AppSheetHandle>(null);
  const draftSheet = useRef<AppSheetHandle>(null);
  const reviewSheet = useRef<AppSheetHandle>(null);

  const [candidates, setCandidates] = useState<CountCandidate[]>([]);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<ProductCountLine[]>([]);
  const [loading, setLoading] = useState(false);

  const begin = async () => {
    setLoading(true);
    try {
      const loaded = await loadCountCandidates(shiftId);
      setCandidates(loaded);
      // Al volver a contar se parte de lo que ya estaba confirmado; si no, de lo que llevabas escrito.
      setTexts((previous) => (value ? textsFromLines(value) : previous));
      setIndex(0);
      countSheet.current?.present();
    } catch (error: unknown) {
      haptics.error();
      void notifyDialog({
        title: 'No se pudo cargar el conteo',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    } finally {
      setLoading(false);
    }
  };

  const finish = () => {
    setDraft(buildCountLines(candidates, texts));
    draftSheet.current?.present();
  };

  const confirm = () => {
    onChange(draft);
    haptics.success();
    toast.success('Conteo listo', 'Se guardará junto con el turno.');
    draftSheet.current?.dismiss();
    countSheet.current?.dismiss();
  };

  const showSold = kind === 'closing';
  const summary = value ? summarizeCount(value) : null;

  return (
    <View style={styles.wrap}>
      <View style={styles.texts}>
        <AppText variant="heading">Conteo de productos</AppText>
        <AppText variant="caption" tone="secondary">
          {kind === 'opening'
            ? 'Opcional. Cuenta lo que hay antes de empezar y la app te dice si falta o sobra.'
            : 'Opcional. Cuenta lo que queda y la app te dice si falta o sobra.'}
        </AppText>
      </View>

      {value && summary ? (
        <>
          <CountStats summary={summary} />
          <View style={styles.row}>
            <Button
              label="Ver resumen"
              variant="secondary"
              size="md"
              fullWidth={false}
              style={styles.flex}
              onPress={() => reviewSheet.current?.present()}
            />
            <Button
              label="Volver a contar"
              variant="ghost"
              size="md"
              fullWidth={false}
              style={styles.flex}
              loading={loading}
              onPress={() => {
                void begin();
              }}
            />
          </View>
        </>
      ) : (
        <Button
          label="Contar productos"
          icon={ClipboardList}
          variant="secondary"
          loading={loading}
          onPress={() => {
            void begin();
          }}
        />
      )}

      <ProductCountSheet
        sheetRef={countSheet}
        kind={kind}
        candidates={candidates}
        texts={texts}
        onTextChange={(productId, text) =>
          setTexts((previous) => ({ ...previous, [productId]: text }))
        }
        index={index}
        onIndexChange={setIndex}
        onFinish={finish}
      />

      <CountSummarySheet
        sheetRef={draftSheet}
        lines={draft}
        showSold={showSold}
        mode="draft"
        onBack={() => draftSheet.current?.dismiss()}
        onConfirm={confirm}
      />

      <CountSummarySheet
        sheetRef={reviewSheet}
        lines={value ?? []}
        showSold={showSold}
        mode="saved"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});