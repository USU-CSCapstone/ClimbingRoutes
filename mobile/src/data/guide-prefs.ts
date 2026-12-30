import 'expo-sqlite/localStorage/install';

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useState } from 'react';

import type { LatLng, SearchResult } from '@/core/types';
import { useUserId } from '@/data/auth';
import { keepCover, removeCover } from '@/data/keep-cover';

export type SavedPlace = Extract<SearchResult, { kind: 'area' }> & { location?: LatLng | null };
type Library = { favorite?: SavedPlace; places: SavedPlace[] };
const EMPTY: Library = { places: [] };
const prefix = (id?: string) => 'guide:' + (id ?? 'guest') + ':';

// Like units, these choices live on this device. Give each account its own
// keys, including separate pictures for each climbing area.
function useLocalValue<T>(name: string, initial: T) {
  const client = useQueryClient();
  const key = prefix(useUserId()) + name;
  const queryKey = ['guide', key];
  const { data } = useQuery({
    // Local values are read once. Only save() changes them while mounted.
    queryKey, queryFn: skipToken,
    initialData: (): T => {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : initial;
      } catch {
        return initial;
      }
    },
  });
  function save(value: T) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    client.setQueryData(queryKey, value);
  }
  return [data as T, save] as const;
}

export function useLibrary() {
  const [library, save] = useLocalValue('places', EMPTY);
  const [error, setError] = useState(false);
  function update(next: Library) {
    try {
      save(next);
      setError(false);
      return true;
    } catch {
      setError(true);
      return false;
    }
  }
  function toggle(place: SavedPlace) {
    const rest = library.places.filter((p) => p.uuid !== place.uuid);
    update({ ...library, places: rest.length === library.places.length ? [place, ...rest] : rest });
  }
  return { ...library, toggle, error, choose: (favorite?: SavedPlace) => update({ ...library, favorite }) };
}

export function useCoverPhoto(slot: string) {
  const [uri, save] = useLocalValue<string | null>('cover:' + slot, null);
  const [error, setError] = useState(false);
  function replace(next: string | null) {
    try {
      save(next);
      if (uri) removeCover(uri);
      setError(false);
    } catch {
      if (next) removeCover(next);
      setError(true);
    }
  }
  async function choose() {
    setError(false);
    try {
      const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.78 });
      if (!result.canceled) replace(await keepCover(result.assets[0].uri));
    } catch {
      setError(true);
    }
  }
  return { uri, choose, reset: () => replace(null), error };
}

export function forgetGuide(id: string) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix(id))) continue;
      const value = localStorage.getItem(key);
      if (key.startsWith(prefix(id) + 'cover:') && value) removeCover(JSON.parse(value));
      localStorage.removeItem(key);
    }
  } catch {
    // Storage can be unavailable in a private window.
  }
}
