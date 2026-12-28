import { CircleCheck, CircleX, Info, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { toastDurationMs, type ToastKind } from '@/lib/toast-duration';
import { makeStyles, radius, spacing, useTheme, type ColorKey } from '@/theme';
import type { ToastData } from './toast.store';

type Props = {
  toast: ToastData;
  onClose: (id: number) => void;
};

const LOOK: Record<ToastKind, { icon: LucideIcon; color: ColorKey; background: ColorKey }> = {
  success: { icon: CircleCheck, color: 'success', background: 'successSoft' },
  error: { icon: CircleX, color: 'danger', background: 'dangerSoft' },
  warning: { icon: TriangleAlert, color: 'warning', background: 'warningSoft' },
  info: { icon: Info, color: 'textSecondary', background: 'surfaceMuted' },
};

/** Posición fuera de la pantalla, arriba. */
const HIDDEN_OFFSET = -240;

const useStyles = makeStyles(({ colors, shadows }) => ({
  wrap: { width: '100%', maxWidth: 480 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadows.floating,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.xs },
}));

export function ToastCard({ toast, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { id, kind, title, message } = toast;
  const [translateY] = useState(() => new Animated.Value(HIDDEN_OFFSET));
  const look = LOOK[kind];
  const Icon = look.icon;

  const hide = useCallback(() => {
    Animated.timing(translateY, {
      toValue: HIDDEN_OFFSET,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onClose(id);
      }
    });
  }, [translateY, onClose, id]);

  useEffect(() => {
    Animated.timing(translateY, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(hide, toastDurationMs(kind, message !== null));
    return () => clearTimeout(timer);
  }, [hide, translateY, kind, message]);

  const panResponder = useMemo(() => {
    const settle = () =>
      Animated.timing(translateY, { toValue: 0, duration: 160, useNativeDriver: true }).start();

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dy) > 8 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_event, gesture) => {
        translateY.setValue(Math.min(0, gesture.dy));
      },
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy < -24 || gesture.vy < -0.6) {
          hide();
        } else {
          settle();
        }
      },
      onPanResponderTerminate: settle,
    });
  }, [translateY, hide]);

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.wrap, { transform: [{ translateY }] }]}
      {...panResponder.panHandlers}
    >
      <Pressable accessibilityLabel={`${title}. Toca para cerrar`} onPress={hide} style={styles.card}>
        <View style={[styles.iconWrap, { backgroundColor: colors[look.background] }]}>
          <Icon size={22} color={colors[look.color]} strokeWidth={2} />
        </View>
        <View style={styles.texts}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {title}
          </AppText>
          {message ? (
            <AppText variant="caption" tone="secondary" numberOfLines={3}>
              {message}
            </AppText>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}