import { StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import { AppText, type TextTone } from './AppText';

type Props = {
  label: string;
  value: string;
  /** Resalta la fila: etiqueta en negrita y valor grande. */
  strong?: boolean;
  valueTone?: TextTone;
  /** Texto pequeño bajo la etiqueta. */
  hint?: string;
};

export function ValueRow({ label, value, strong = false, valueTone = 'default', hint }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.label}>
        <AppText variant={strong ? 'bodyStrong' : 'body'} tone={strong ? 'default' : 'secondary'}>
          {label}
        </AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <AppText variant={strong ? 'price' : 'bodyStrong'} tone={valueTone}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  label: { flex: 1, gap: spacing.xs },
});