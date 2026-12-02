import { type Href, useSegments } from 'expo-router';

import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';

/** A wall's page: its 3D model, or a prompt to scan it if it has none yet. */
export function wallHref(uuid: Uuid, route?: Uuid): Href {
  return (route ? `/walls/${uuid}?route=${route}` : `/walls/${uuid}`) as Href;
}

/**
 * Area and climb pages are shared by the Explore, Map and Search tabs. Links must
 * name the current tab's group so the page opens inside that tab's stack.
 */
export function useHrefs() {
  const segments = useSegments() as string[];
  const { data: published } = usePublishedWalls();
  const group = segments.find((s) => s === '(search)' || s === '(map)') ?? '(explore)';
  return {
    /** Walls open their wall page; other areas list what's in them. */
    area: (uuid: Uuid, isWall = false) =>
      isWall || published?.has(uuid) ? wallHref(uuid) : (`/(tabs)/${group}/area/${uuid}` as Href),
    climb: (uuid: Uuid) => `/(tabs)/${group}/climb/${uuid}` as Href,
  };
}
