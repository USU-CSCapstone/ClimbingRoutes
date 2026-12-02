import { type Href, router } from 'expo-router';

import { hasFilters, matchesClimb } from '@/core/filters';
import type { Uuid } from '@/core/types';
import { wallRoutes } from '@/core/walls';
import { useFilters } from '@/data/filters';
import { useRouteLines } from '@/data/models';
import { useArea } from '@/data/queries';
import { lineColor, placeName, wallFacts } from '@/ui/wall/parts';
import type { ShownRoute } from '@/ui/wall/types';

/** What both wall pages show: the wall's routes in order, with the lines drawn on its model if it has one. */
export function useWall(wallUuid: Uuid, modelId: string | undefined, selected: Uuid | null) {
  const area = useArea(wallUuid);
  const saved = useRouteLines(modelId);
  const filters = useFilters();
  const filtered = hasFilters(filters);

  // A copy saved on the device counts, so a wall that has loaded once works offline.
  const linesKnown = saved.data !== undefined;
  // Wait for OpenBeta's order so each route keeps its number.
  const routes: ShownRoute[] = area.data
    ? wallRoutes(area.data.climbs, saved.data ?? []).map((r) => ({
        ...r,
        color: lineColor(r.grade),
        // Distance doesn't apply here: this wall was picked already.
        dimmed: filtered && !matchesClimb(r, filters),
      }))
    : [];
  const matching = routes.filter((r) => !r.dimmed).length;
  const index = routes.findIndex((r) => r.uuid === selected);
  const routesMessage = area.isPending
    ? 'Loading routes…'
    : area.error
      ? `Couldn't load the routes: ${area.error.message}`
      : routes.length === 0
        ? 'OpenBeta lists no routes on this wall'
        : null;

  function back() {
    if (router.canGoBack()) router.back();
    else {
      // Opened from a link: go up to the wall's area, not back to a page that links here.
      const parent = area.data?.path.at(-1);
      router.replace((parent ? `/(tabs)/(explore)/area/${parent.uuid}` : '/(tabs)/(explore)/explore') as Href);
    }
  }

  return {
    area,
    saved,
    routes,
    linesKnown,
    index,
    selectedRoute: routes[index] ?? null,
    facts: wallFacts(routes, linesKnown),
    place: placeName(area.data),
    filterLabel: filtered ? `${matching} of ${routes.length} match` : 'Filters',
    routesMessage,
    back,
  };
}
