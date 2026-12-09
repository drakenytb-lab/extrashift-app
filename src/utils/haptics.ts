import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Triggers selection haptic feedback safely on native platforms only. */
export function hapticSelection(): void {
  if (Platform.OS === 'web') return;
  try {
    Haptics.selectionAsync().catch(() => {});
  } catch {
    // Ignore on unsupported devices
  }
}

/** Triggers light impact haptic feedback safely on native platforms only. */
export function hapticImpact(): void {
  if (Platform.OS === 'web') return;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  } catch {
    // Ignore on unsupported devices
  }
}

/** Triggers success notification haptic feedback safely on native platforms only. */
export function hapticSuccess(): void {
  if (Platform.OS === 'web') return;
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  } catch {
    // Ignore on unsupported devices
  }
}

/** Triggers error notification haptic feedback safely on native platforms only. */
export function hapticError(): void {
  if (Platform.OS === 'web') return;
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  } catch {
    // Ignore on unsupported devices
  }
}
