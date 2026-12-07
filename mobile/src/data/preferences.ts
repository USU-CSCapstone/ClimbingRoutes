// How the app is set up on this device: units, light or dark, haptics, and
// whether scans keep where each photo was taken. Kept on the device, like the
// cellular switch, so they apply signed in or out and don't follow an account
// to another phone.
import 'expo-sqlite/localStorage/install';

import { useSyncExternalStore } from 'react';

import type { Units } from '@/core/units';

/** `auto` follows the phone or the browser. */
export type Appearance = 'auto' | 'light' | 'dark';

export interface Preferences {
  units: Units;
  appearance: Appearance;
  /** The small taps a phone gives when something is picked or saved. */
  haptics: boolean;
  /** Save where the phone was with each photo of a scan, when location access allows it. */
  scanLocation: boolean;
}

const KEY = 'preferences';
const DEFAULTS: Preferences = { units: 'feet', appearance: 'auto', haptics: true, scanLocation: true };

const listeners = new Set<() => void>();
let current = read();

/** What's saved, with a default for anything missing or not understood. */
function read(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<keyof Preferences, unknown>>;
    return {
      units: saved.units === 'meters' ? 'meters' : DEFAULTS.units,
      appearance: saved.appearance === 'light' || saved.appearance === 'dark' ? saved.appearance : DEFAULTS.appearance,
      haptics: typeof saved.haptics === 'boolean' ? saved.haptics : DEFAULTS.haptics,
      scanLocation: typeof saved.scanLocation === 'boolean' ? saved.scanLocation : DEFAULTS.scanLocation,
    };
  } catch {
    return DEFAULTS;
  }
}

/** The preferences right now, for code that isn't a component. */
export function getPreferences(): Preferences {
  return current;
}

export function setPreference<K extends keyof Preferences>(key: K, value: Preferences[K]) {
  current = { ...current, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Not saved: it still applies until the app closes.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The preferences, re-read by the component whenever one changes. */
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getPreferences, getPreferences);
}
