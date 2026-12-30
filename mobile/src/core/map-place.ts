import { extentOf, type MapView } from './map';
import type { Crumb, MapArea, MapNode, Uuid } from './types';

export function inView(node: MapNode, view: MapView) {
  const [west, south, east, north] = view.bbox;
  const { lat, lng } = node.location;
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

export function bounds(area?: MapArea | null) {
  return area && (area.bbox ?? extentOf(area.children));
}

/** Follow the nearest climbing location, even where two canyons' boxes overlap. */
export function mapPlace(view: MapView, nodes: MapNode[], areas: Map<Uuid, MapArea>, parentOf: Map<Uuid, Uuid>) {
  const [west, south, east, north] = view.bbox;
  const { lat, lng } = view.center ?? { lat: (south + north) / 2, lng: (east + west) / 2 };
  const scale = Math.cos(lat * Math.PI / 180);
  const distance = (n: MapNode) => ((n.location.lng - lng) * scale) ** 2 + (n.location.lat - lat) ** 2;
  let nearest: MapNode | undefined;
  for (const node of nodes) {
    if (!nearest || distance(node) < distance(nearest)) nearest = node;
  }
  if (!nearest) return {};
  const parent = areas.get(parentOf.get(nearest.uuid) ?? '');
  const grandparent = parent && areas.get(parent.path.at(-1)?.uuid ?? '');
  const container = grandparent?.children.find((child) => child.uuid === parent?.uuid);
  const state = parent?.path[1] ?? (parent?.path.length === 1 ? container : nearest);
  if (!state) return {};
  const stateBounds = bounds(areas.get(state.uuid));
  // A state name is more useful than a single canyon when viewing a whole state.
  const wholeState = stateBounds && (east - west >= (stateBounds[2] - stateBounds[0]) * 0.95 ||
    north - south >= (stateBounds[3] - stateBounds[1]) * 0.95);
  let area: Crumb = (nearest.isLeaf ? container : nearest) ?? state;
  // Bouldering sectors inside a named canyon share its location label.
  if (container && / bouldering$/i.test(area.name) && area.name.startsWith(container.name + ' ')) area = container;
  if (parent && / bouldering$/i.test(area.name) && area.name.startsWith((parent.path.at(-1)?.name ?? '') + ' ')) {
    area = parent.path.at(-1)!;
  }
  return { area: wholeState ? state : area, state, stateBounds };
}
