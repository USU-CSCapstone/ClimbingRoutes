import { type Href, useSegments } from 'expo-router';

import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';

/**
 * Area and climb pages are shared by the Explore, Map and Search tabs. Links must
 * name the current tab's group so the page opens inside that tab's stack.
 */
export function useHrefs() {
  const segments = useSegments() as string[];
  const { data: published } = usePublishedWalls();
  const group = segments.find((s) => s === '(search)' || s === '(map)') ?? '(explore)';
  return {
    // A wall with a 3D model opens straight in the 3D view (#85).
    area: (uuid: Uuid) =>
      (published?.has(uuid) ? `/walls/${uuid}` : `/(tabs)/${group}/area/${uuid}`) as Href,
    climb: (uuid: Uuid) => `/(tabs)/${group}/climb/${uuid}` as Href,
  };
}
