import * as Haptics from 'expo-haptics';

/** Haptics never block or throw: on web or devices without vibration they quietly do nothing. */
const safe = async (fn: () => Promise<void>) => {
  try {
    await fn();
  } catch {
    /* no vibration here */
  }
};

export const tap = () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const select = () => safe(() => Haptics.selectionAsync());
export const success = () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
