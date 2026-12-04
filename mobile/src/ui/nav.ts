import { type Href, useSegments } from 'expo-router';

import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';

type TabGroup = '(explore)' | '(map)' | '(search)';

/** A wall's full-screen 3D model, with one of its routes picked if given. */
export function wallHref(uuid: Uuid, route?: Uuid): Href {
  return (route ? `/walls/${uuid}?route=${route}` : `/walls/${uuid}`) as Href;
}

/** A wall's page, for links from outside the tabs, like the 3D view's Back. Opens in Explore. */
export function wallPageHref(uuid: Uuid, group: TabGroup = '(explore)'): Href {
  return `/(tabs)/${group}/wall/${uuid}` as Href;
}

/**
 * Area, wall and route pages are shared by the Explore, Map and Search tabs. Links
 * must name the current tab's group so the page opens inside that tab's stack.
 */
export function useHrefs() {
  const segments = useSegments() as string[];
  const { data: published } = usePublishedWalls();
  const group = (segments.find((s) => s === '(search)' || s === '(map)') ?? '(explore)') as TabGroup;
  const wall = (uuid: Uuid) => wallPageHref(uuid, group);
  return {
    /** A wall opens its wall page; other areas list what's in them. */
    area: (uuid: Uuid, isWall = false) =>
      isWall || published?.has(uuid) ? wall(uuid) : (`/(tabs)/${group}/area/${uuid}` as Href),
    wall,
    climb: (uuid: Uuid) => `/(tabs)/${group}/climb/${uuid}` as Href,
  };
}
