import { CircleHelp, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { haptics } from '@/lib/haptics';
import { makeStyles, radius, spacing, useTheme, type ColorKey } from '@/theme';
import { useDialogStore, type DialogRequest, type DialogTone } from './dialog.store';

const LOOK: Record<DialogTone, { icon: LucideIcon; color: ColorKey; background: ColorKey }> = {
  default: { icon: CircleHelp, color: 'primary', background: 'surfaceMuted' },
  danger: { icon: Trash2, color: 'danger', background: 'dangerSoft' },
  warning: { icon: TriangleAlert, color: 'warning', background: 'warningSoft' },
};

const useStyles = makeStyles(({ colors, shadows }) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing.xxl,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    ...shadows.floating,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { alignSelf: 'stretch', gap: spacing.sm },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: spacing.sm },
}));

/** Capa que muestra los diálogos. Va una sola vez, al final de los proveedores de la app. */
export function DialogHost() {
  const current = useDialogStore((state) => state.current);
  const answer = useDialogStore((state) => state.answer);

  if (!current) {
    return null;
  }

  return <DialogView key={current.id} request={current} onAnswer={answer} />;
}

type ViewProps = {
  request: DialogRequest;
  onAnswer: (id: number, confirmed: boolean) => void;
};

function DialogView({ request, onAnswer }: ViewProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [progress] = useState(() => new Animated.Value(0));
  const answered = useRef(false);
  const look = LOOK[request.tone];
  const Icon = look.icon;

  useEffect(() => {
    if (request.tone !== 'default') {
      haptics.warning();
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress, request.tone]);

  const respond = (confirmed: boolean) => {
    if (answered.current) {
      return;
    }
    answered.current = true;
    onAnswer(request.id, confirmed);
  };

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });

  return (
    <Modal
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={() => respond(false)}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={() => respond(false)}
        />

        <Animated.View
          accessibilityViewIsModal
          style={[styles.card, { opacity: progress, transform: [{ scale }] }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors[look.background] }]}>
            <Icon size={28} color={colors[look.color]} strokeWidth={1.75} />
          </View>

          <View style={styles.texts}>
            <AppText variant="title" style={styles.center}>
              {request.title}
            </AppText>
            {request.message ? (
              <AppText tone="secondary" style={styles.center}>
                {request.message}
              </AppText>
            ) : null}
          </View>

          <View style={styles.actions}>
            <Button
              label={request.confirmLabel}
              variant={request.tone === 'danger' ? 'danger' : 'primary'}
              onPress={() => respond(true)}
            />
            {request.cancelLabel ? (
              <Button label={request.cancelLabel} variant="ghost" onPress={() => respond(false)} />
            ) : null}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}