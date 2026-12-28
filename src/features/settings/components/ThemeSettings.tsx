import { Moon, Smartphone, Sun, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { confirmDialog, notifyDialog } from '@/components/dialog/dialog';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import {
  THEME_MODES,
  THEME_MODE_DESCRIPTIONS,
  THEME_MODE_LABELS,
  type ThemeMode,
} from '@/domain/appearance';
import { useCartStore } from '@/features/sales/store/cart.store';
import { haptics } from '@/lib/haptics';
import { restartApp } from '@/lib/restart';
import { colors, radius, spacing } from '@/theme';
import { persistThemeMode, themeMode } from '@/theme/appearance';
import { palettes, type Palette } from '@/theme/palettes';

const ICONS: Record<ThemeMode, LucideIcon> = {
  system: Smartphone,
  light: Sun,
  dark: Moon,
};

export function ThemeSettings() {
  const [pending, setPending] = useState<ThemeMode | null>(null);
  const active = pending ?? themeMode;

  const select = async (mode: ThemeMode) => {
    if (mode === themeMode || pending !== null) {
      return;
    }

    const confirmed = await confirmDialog({
      title: 'Cambiar el tema',
      message:
        'La app se reiniciará un momento para aplicar el tema. Si tienes una venta en curso, se guardará como pausada para que no la pierdas.',
      confirmLabel: 'Cambiar tema',
    });
    if (!confirmed) {
      return;
    }

    setPending(mode);
    try {
      await useCartStore.getState().pauseCurrent();
      persistThemeMode(mode);
      haptics.success();
      // Un instante para que el sistema aplique el cambio antes de reiniciar.
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
      await restartApp('Cambio de tema');
    } catch (error: unknown) {
      setPending(null);
      haptics.error();
      void notifyDialog({
        title: 'No se pudo cambiar el tema',
        message: error instanceof Error ? error.message : 'Intenta de nuevo.',
        tone: 'danger',
      });
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.texts}>
        <AppText variant="heading">Apariencia</AppText>
        <AppText tone="secondary">Elige cómo quieres ver la app.</AppText>
      </View>

      <View style={styles.row}>
        {THEME_MODES.map((mode) => {
          const selected = active === mode;
          const Icon = ICONS[mode];

          return (
            <Pressable
              key={mode}
              accessibilityRole="radio"
              accessibilityLabel={THEME_MODE_LABELS[mode]}
              accessibilityState={{ selected }}
              disabled={pending !== null}
              onPress={() => {
                void select(mode);
              }}
              style={[
                styles.tile,
                { borderColor: selected ? colors.primary : colors.border },
              ]}
            >
              <Preview mode={mode} />
              <View style={styles.label}>
                <Icon
                  size={16}
                  color={selected ? colors.primary : colors.textMuted}
                  strokeWidth={2}
                />
                <AppText variant="label" tone={selected ? 'default' : 'secondary'}>
                  {THEME_MODE_LABELS[mode]}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <AppText variant="caption" tone="muted">
        {THEME_MODE_DESCRIPTIONS[active]}
      </AppText>
    </Card>
  );
}

/** Miniatura de cómo se ve el tema. "Automático" muestra los dos lado a lado. */
function Preview({ mode }: { mode: ThemeMode }) {
  return (
    <View style={styles.preview}>
      {mode === 'system' ? (
        <>
          <Swatch palette={palettes.light} />
          <Swatch palette={palettes.dark} />
        </>
      ) : (
        <Swatch palette={palettes[mode]} />
      )}
    </View>
  );
}

function Swatch({ palette }: { palette: Palette }) {
  return (
    <View style={[styles.swatch, { backgroundColor: palette.background }]}>
      <View style={[styles.swatchCard, { backgroundColor: palette.surface }]} />
      <View style={[styles.swatchDot, { backgroundColor: palette.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  texts: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 2,
    borderRadius: radius.lg,
  },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  preview: {
    flexDirection: 'row',
    height: 64,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  swatch: { flex: 1, padding: spacing.sm, justifyContent: 'space-between' },
  swatchCard: { height: 18, borderRadius: radius.sm },
  swatchDot: { width: 16, height: 16, borderRadius: radius.pill },
});