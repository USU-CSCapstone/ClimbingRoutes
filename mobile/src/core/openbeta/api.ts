// Area and climb lookups by uuid, mapped from OpenBeta's GraphQL shape to core types.
import { type AreaStats, FILTER_TYPES } from '../filters';
import { pickGrade } from '../grades';
import { compareNames, displayName } from '../names';
import type {
  Area,
  AreaSummary,
  Climb,
  ClimbSummary,
  Crumb,
  Discipline,
  GradeSystem,
  LatLng,
  MapArea,
  MapNode,
  Uuid,
} from '../types';
import { gql } from './graphql';

type ObGrades = Partial<Record<GradeSystem, string | null>> | null;

interface ObType {
  sport?: boolean;
  trad?: boolean;
  tr?: boolean;
  bouldering?: boolean;
  alpine?: boolean;
  ice?: boolean;
  mixed?: boolean;
  aid?: boolean;
  snow?: boolean;
  deepwatersolo?: boolean;
}

interface ObClimbSummary {
  uuid: string;
  name: string;
  fa: string | null;
  grades: ObGrades;
  type: ObType | null;
  metadata: { leftRightIndex: number | null } | null;
}

interface ObClimb extends ObClimbSummary {
  length: number | null;
  boltsCount: number | null;
  ancestors: string[];
  pathTokens: string[];
  content: { description: string | null; location: string | null; protection: string | null } | null;
  metadata: {
    leftRightIndex: number | null;
    lat: number | null;
    lng: number | null;
    mp_id: string | null;
  } | null;
}

interface ObAreaSummary {
  uuid: string;
  area_name: string;
  totalClimbs: number | null;
  metadata: { leaf: boolean | null; isBoulder: boolean | null; lat?: number | null; lng?: number | null } | null;
}

interface ObArea extends ObAreaSummary {
  ancestors: string[];
  pathTokens: string[];
  content: { description: string | null } | null;
  metadata: {
    leaf: boolean | null;
    isBoulder: boolean | null;
    lat: number | null;
    lng: number | null;
  } | null;
  children: ObAreaSummary[];
  climbs: ObClimbSummary[];
}

const GRADES = 'grades { yds vscale french font uiaa ewbank wi }';
const TYPE = 'type { sport trad tr bouldering alpine ice mixed aid snow deepwatersolo }';

const AREA_QUERY = `
query Area($uuid: ID) {
  area(uuid: $uuid) {
    uuid area_name totalClimbs ancestors pathTokens
    content { description }
    metadata { leaf isBoulder lat lng }
    children { uuid area_name totalClimbs metadata { leaf isBoulder lat lng } }
    climbs { uuid name fa ${GRADES} ${TYPE} metadata { leftRightIndex } }
  }
}`;

const CLIMB_QUERY = `
query Climb($uuid: ID) {
  climb(uuid: $uuid) {
    uuid name fa length boltsCount ancestors pathTokens
    ${GRADES} ${TYPE}
    content { description location protection }
    metadata { leftRightIndex lat lng mp_id }
  }
}`;

// Nested areas come back with no bbox, so each area's bbox is read from its own query.
const MAP_AREA_QUERY = `
query MapArea($uuid: ID) {
  area(uuid: $uuid) {
    uuid
    ancestors
    pathTokens
    metadata { bbox }
    children { uuid area_name totalClimbs metadata { leaf lat lng } }
  }
}`;

interface ObMapArea {
  uuid: string;
  ancestors: string[];
  pathTokens: string[];
  metadata: { bbox: number[] | null } | null;
  children: {
    uuid: string;
    area_name: string;
    totalClimbs: number | null;
    metadata: { leaf: boolean | null; lat: number | null; lng: number | null } | null;
  }[];
}

/** An area's children as map dots, skipping ones with no coordinates or no routes. */
export async function fetchMapArea(uuid: Uuid, signal?: AbortSignal): Promise<MapArea | null> {
  const { area } = await gql<{ area: ObMapArea | null }>(MAP_AREA_QUERY, { uuid }, signal);
  if (!area) return null;
  const children: MapNode[] = [];
  for (const c of area.children) {
    const location = toLatLng(c.metadata?.lat, c.metadata?.lng);
    if (!location || !c.totalClimbs) continue;
    children.push({
      uuid: c.uuid,
      name: displayName(c.area_name),
      totalClimbs: c.totalClimbs,
      isLeaf: c.metadata?.leaf ?? false,
      location,
    });
  }
  const bbox = area.metadata?.bbox;
  return {
    uuid: area.uuid,
    path: toCrumbs(area.ancestors, area.pathTokens).slice(0, -1), // ancestors include the area itself
    bbox: bbox?.length === 4 ? [bbox[0], bbox[1], bbox[2], bbox[3]] : null,
    children,
  };
}

// Kept out of the area and map queries: for the whole USA it's 130 KB instead of 8 KB,
// so it's only fetched while a grade or type filter is set.
const CHILD_STATS_QUERY = `
query ChildStats($uuid: ID) {
  area(uuid: $uuid) {
    children {
      uuid
      aggregate {
        byGrade { label count }
        byDiscipline { ${FILTER_TYPES.map((d) => `${d} { total }`).join(' ')} }
      }
    }
  }
}`;

interface ObChildStats {
  uuid: string;
  aggregate: {
    byGrade: { label: string; count: number }[] | null;
    byDiscipline: Partial<Record<Discipline, { total: number | null } | null>> | null;
  } | null;
}

/** Climb counts by grade and type for each of an area's children. */
export async function fetchChildStats(uuid: Uuid, signal?: AbortSignal): Promise<Record<Uuid, AreaStats>> {
  const { area } = await gql<{ area: { children: ObChildStats[] } | null }>(CHILD_STATS_QUERY, { uuid }, signal);
  const stats: Record<Uuid, AreaStats> = {};
  for (const c of area?.children ?? []) {
    if (!c.aggregate) continue;
    const byGrade: AreaStats['byGrade'] = {};
    for (const g of c.aggregate.byGrade ?? []) byGrade[g.label] = (byGrade[g.label] ?? 0) + g.count;
    const byType: AreaStats['byType'] = {};
    for (const [d, v] of Object.entries(c.aggregate.byDiscipline ?? {})) {
      if (v?.total) byType[d as Discipline] = v.total;
    }
    stats[c.uuid] = { byGrade, byType };
  }
  return stats;
}

export async function fetchArea(uuid: Uuid, signal?: AbortSignal): Promise<Area | null> {
  const { area } = await gql<{ area: ObArea | null }>(AREA_QUERY, { uuid }, signal);
  if (!area) return null;
  const path = toCrumbs(area.ancestors, area.pathTokens);
  return {
    ...toAreaSummary(area),
    path: path.slice(0, -1), // ancestors include the area itself
    description: text(area.content?.description),
    location: toLatLng(area.metadata?.lat, area.metadata?.lng),
    children: area.children.map(toAreaSummary).sort((a, b) => compareNames(a.name, b.name)),
    climbs: area.climbs.map(toClimbSummary).sort(byLeftRight),
  };
}

export async function fetchClimb(uuid: Uuid, signal?: AbortSignal): Promise<Climb | null> {
  const { climb } = await gql<{ climb: ObClimb | null }>(CLIMB_QUERY, { uuid }, signal);
  if (!climb) return null;
  return {
    ...toClimbSummary(climb),
    path: toCrumbs(climb.ancestors, climb.pathTokens),
    lengthMeters: positive(climb.length),
    bolts: positive(climb.boltsCount),
    description: text(climb.content?.description),
    locationText: text(climb.content?.location),
    protection: text(climb.content?.protection),
    location: toLatLng(climb.metadata?.lat, climb.metadata?.lng),
    mpId: text(climb.metadata?.mp_id),
  };
}

function toAreaSummary(a: ObAreaSummary): AreaSummary {
  return {
    uuid: a.uuid,
    name: displayName(a.area_name),
    totalClimbs: a.totalClimbs ?? 0,
    isLeaf: a.metadata?.leaf ?? false,
    isBoulder: a.metadata?.isBoulder ?? false,
    location: toLatLng(a.metadata?.lat, a.metadata?.lng),
  };
}

function toClimbSummary(c: ObClimbSummary): ClimbSummary {
  const disciplines = toDisciplines(c.type);
  const lr = c.metadata?.leftRightIndex;
  const allGrades: ClimbSummary['allGrades'] = {};
  for (const [system, value] of Object.entries(c.grades ?? {})) {
    if (value) allGrades[system as GradeSystem] = value;
  }
  return {
    uuid: c.uuid,
    name: displayName(c.name),
    grade: pickGrade(c.grades, disciplines),
    allGrades,
    disciplines,
    fa: text(c.fa),
    leftRightIndex: lr != null && lr >= 0 ? lr : null,
  };
}

const DISCIPLINE_FLAGS: [keyof ObType, Discipline][] = [
  ['sport', 'sport'],
  ['trad', 'trad'],
  ['tr', 'tr'],
  ['bouldering', 'boulder'],
  ['alpine', 'alpine'],
  ['ice', 'ice'],
  ['mixed', 'mixed'],
  ['aid', 'aid'],
  ['deepwatersolo', 'dws'],
  ['snow', 'snow'],
];

function toDisciplines(type: ObType | null): Discipline[] {
  if (!type) return [];
  return DISCIPLINE_FLAGS.filter(([flag]) => type[flag]).map(([, d]) => d);
}

/** OpenBeta keeps ancestor uuids and names in two parallel arrays. */
function toCrumbs(uuids: string[], names: string[]): Crumb[] {
  return uuids.map((uuid, i) => ({ uuid, name: displayName(names[i] ?? '') }));
}

/** Climbs with a left-to-right index come first in that order, the rest by name. */
function byLeftRight(a: ClimbSummary, b: ClimbSummary): number {
  if (a.leftRightIndex != null && b.leftRightIndex != null) {
    return a.leftRightIndex - b.leftRightIndex;
  }
  if (a.leftRightIndex != null) return -1;
  if (b.leftRightIndex != null) return 1;
  return compareNames(a.name, b.name);
}

function toLatLng(lat: number | null | undefined, lng: number | null | undefined): LatLng | null {
  return lat != null && lng != null ? { lat, lng } : null;
}

/** OpenBeta uses -1 or 0 for unknown lengths and bolt counts. */
function positive(n: number | null | undefined): number | null {
  return n != null && n > 0 ? n : null;
}

function text(s: string | null | undefined): string | null {
  const t = s?.trim();
  return t ? t : null;
}
