import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, typography, useTheme } from '@/theme';
import { AppText } from './AppText';

type Props = TextInputProps & {
  label?: string;
  error?: string;
  hint?: string;
  icon?: LucideIcon;
  suffix?: string;
  /** Usar true cuando el campo está dentro de un AppSheet. */
  inSheet?: boolean;
  /** Si se pasa, aparece una cruz para limpiar cuando el campo tiene texto. */
  onClear?: () => void;
};

const useStyles = makeStyles(({ colors }) => ({
  wrapper: { gap: spacing.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: spacing.md,
  },
  clear: {
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

export function TextField({
  label,
  error,
  hint,
  icon: Icon,
  suffix,
  inSheet = false,
  onClear,
  onFocus,
  onBlur,
  style,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const Input = (inSheet ? BottomSheetTextInput : TextInput) as typeof TextInput;
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;
  const showClear = onClear !== undefined && typeof rest.value === 'string' && rest.value !== '';

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
      ) : null}

      <View style={[styles.field, { borderColor }]}>
        {Icon ? <Icon size={20} color={colors.textMuted} strokeWidth={1.75} /> : null}
        <Input
          {...rest}
          style={[styles.input, style]}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Borrar texto"
            hitSlop={10}
            onPress={() => {
              haptics.tap();
              onClear();
            }}
            style={styles.clear}
          >
            <X size={14} color={colors.textSecondary} strokeWidth={2.5} />
          </Pressable>
        ) : null}
        {suffix ? (
          <AppText variant="label" tone="muted">
            {suffix}
          </AppText>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}