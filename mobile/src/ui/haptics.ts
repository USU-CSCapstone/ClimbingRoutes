// The small taps a phone gives. All of them go through here, so turning
// Haptics off in Settings silences every one. The web has none, and a phone
// that can't give one is left quiet.
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { getPreferences } from '@/data/preferences';

function allowed(): boolean {
  return Platform.OS !== 'web' && getPreferences().haptics;
}

/** The light tap for picking something or flipping a control. */
export function tap() {
  if (allowed()) Haptics.selectionAsync().catch(() => {});
}

/** A firmer tap for something that landed, like a photo being taken. */
export function thud() {
  if (allowed()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** The buzz for something that went wrong. */
export function buzz() {
  if (allowed()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
}
