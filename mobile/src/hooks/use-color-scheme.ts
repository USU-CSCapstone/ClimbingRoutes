import { useColorScheme as useDeviceColorScheme } from 'react-native';

import { usePreferences } from '@/data/preferences';

/**
 * Light or dark: the one picked under Settings, Appearance, or the device's
 * own when that's left on Auto. Every screen reads it from here rather than
 * from React Native, so the choice in Settings applies everywhere.
 */
export function useColorScheme() {
  const device = useDeviceColorScheme();
  const { appearance } = usePreferences();
  return appearance === 'auto' ? device : appearance;
}
