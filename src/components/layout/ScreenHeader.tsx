import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { IconButton } from '@/components/ui/IconButton';
import { spacing } from '@/theme';

type Props = {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
  right?: ReactNode;
};

export function ScreenHeader({ title, eyebrow, onBack, right }: Props) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <IconButton
          icon={ChevronLeft}
          onPress={onBack}
          accessibilityLabel="Volver"
          variant="plain"
        />
      ) : null}
      <View style={styles.texts}>
        {eyebrow ? <AppText tone="secondary">{eyebrow}</AppText> : null}
        <AppText variant="display">{title}</AppText>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
  texts: { flex: 1, gap: spacing.xs },
});