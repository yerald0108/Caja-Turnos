import * as Haptics from 'expo-haptics';

let enabled = true;

/** Activa o desactiva todas las vibraciones de la app. */
export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

function run(action: () => Promise<void>): void {
  if (!enabled) {
    return;
  }
  action().catch(() => undefined);
}

export const haptics = {
  tap: () => run(() => Haptics.selectionAsync()),
  press: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () =>
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () =>
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () =>
    run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};