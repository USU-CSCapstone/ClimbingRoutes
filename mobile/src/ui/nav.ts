import { type Href, router, useSegments } from 'expo-router';
import { createContext } from 'react';

import { ROOT_AREA } from '@/core/config';
import type { Uuid } from '@/core/types';
import { usePublishedWalls } from '@/data/models';

type TabGroup = '(explore)' | '(map)' | '(search)';

/** The map owns its sheet, but the tabs draw the floating bar above it. */
export const MapSheetVisibility = createContext<(shown: boolean) => void>(() => {});

/** Give an explicit area link a fresh camera, even on a second visit. */
export function openMap(focus = 'logan') {
  router.navigate({ pathname: '/(tabs)/(map)/map', params: { focus, visit: String(Date.now()) } });
}

/** The top of Explore, which is the USA's own page. */
export const EXPLORE = '/(tabs)/(explore)/explore' as Href;

/**
 * A wall's page, with one of its routes picked if given. It's the same page for
 * every wall, with or without a 3D model, and it opens over the tabs, so Back
 * returns to wherever it was opened from.
 */
export function wallHref(uuid: Uuid, route?: Uuid): Href {
  return (route ? `/walls/${uuid}?route=${route}` : `/walls/${uuid}`) as Href;
}

/** An area's page in Explore, for links from outside the tabs, like a wall page's way up. */
export function areaHref(uuid: Uuid): Href {
  return uuid === ROOT_AREA.uuid ? EXPLORE : (`/(tabs)/(explore)/area/${uuid}` as Href);
}

/**
 * Back for a screen that opens over the tabs: to wherever it was opened from.
 * Opened from a link there's nowhere to go back to, so it goes to `up`.
 */
export function backOr(up: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(up);
}

/**
 * Area and route pages are shared by the Explore, Map and Search tabs. Links
 * must name the current tab's group so the page opens inside that tab's stack.
 */
export function useHrefs() {
  const segments = useSegments() as string[];
  const { data: published } = usePublishedWalls();
  const group = (segments.find((s) => s === '(search)' || s === '(map)') ?? '(explore)') as TabGroup;
  return {
    /** A wall opens its wall page, and the USA is Explore itself. Other areas list what's in them. */
    area: (uuid: Uuid, isWall = false): Href => {
      if (isWall || published?.has(uuid)) return wallHref(uuid);
      if (uuid === ROOT_AREA.uuid) return EXPLORE;
      return `/(tabs)/${group}/area/${uuid}` as Href;
    },
    wall: wallHref,
    climb: (uuid: Uuid) => `/(tabs)/${group}/climb/${uuid}` as Href,
  };
}
