// Name search for climbs and areas. Typesense is the primary provider; if it
// fails, GraphQL area search keeps area results working (it can't search climbs).
import { ROOT_AREA, TYPESENSE_KEY, TYPESENSE_URL } from '../config';
import { hasFilters, matchesClimb, NO_FILTERS, rangesInUse, type RouteFilters } from '../filters';
import { gradeFromText, gradeSpan } from '../grades';
import { displayName } from '../names';
import { gql } from '../openbeta/graphql';
import type { Discipline, LatLng, SearchResults } from '../types';

export const MIN_QUERY_LENGTH = 2;
const LIMIT = 25;
/**
 * Typesense can't filter on grade, so with a grade filter the name matches are
 * checked here, a page at a time, up to GRADE_PAGES pages.
 */
const GRADE_PAGE = 250;
const GRADE_PAGES = 8;
/** How many name matches a grade filter checks before giving up. */
export const GRADE_CHECK_LIMIT = GRADE_PAGE * GRADE_PAGES;

/**
 * Type and distance filters go to Typesense. Distance applies to routes and
 * walls; bigger areas always show, since some of their walls may be close.
 * Without a user location, distance is ignored.
 */
export async function search(
  query: string,
  filters: RouteFilters = NO_FILTERS,
  user: LatLng | null = null,
  signal?: AbortSignal,
): Promise<SearchResults> {
  const q = query.trim();
  if (q.length < MIN_QUERY_LENGTH) return { areas: [], climbs: [], best: 'climbs' };
  const gradeQuery = /^(?:5\.\d{1,2}[a-d]?|V(?:B|\d{1,2}))[+-]?$/i.test(q);
  try {
    // Grade-only searches use the same bounded scan as a grade filter. Keep
    // any narrower limits the climber already chose.
    if (gradeQuery) {
      const span = gradeSpan(gradeFromText(/^v/i.test(q) ? q.toUpperCase() : q.toLowerCase()));
      if (span) {
        const current = filters[span.system];
        const min = Math.max(span.lo, current?.min ?? span.lo);
        const max = Math.min(span.hi, current?.max ?? span.hi);
        const range = { ...filters, yds: null, vscale: null, [span.system]: { min, max } };
        if (min > max || !rangesInUse(range)[span.system]) return { areas: [], climbs: [], best: 'climbs' };
        return await searchTypesense('*', range, user, signal);
      }
    }
    return await searchTypesense(q, filters, user, signal);
  } catch (err) {
    if (signal?.aborted) throw err;
    // Never cache a service failure as a successful search with no results.
    if (hasFilters(filters) || gradeQuery) {
      throw new Error('Grade and filter search is unavailable. Check your connection and try again.');
    }
    const areas = await searchAreasGraphql(q, signal);
    return { areas, climbs: [], best: 'areas', areasOnly: true };
  }
}

interface TsClimb {
  climbUUID: string;
  climbName: string;
  grade: string;
  disciplines: string[];
  areaNames: string[];
}

interface TsArea {
  areaUUID: string;
  name: string;
  pathTokens: string[];
  totalClimbs: number;
  leaf?: boolean;
}

interface TsHit {
  document: unknown;
  text_match: number;
  text_match_info?: { typo_prefix_score: number };
}

interface TsResponse {
  results: {
    hits?: TsHit[];
    found?: number;
    error?: string;
  }[];
}

async function searchTypesense(
  q: string,
  filters: RouteFilters,
  user: LatLng | null,
  signal?: AbortSignal,
): Promise<SearchResults> {
  const near = user && filters.withinMiles != null ? `(${user.lat},${user.lng},${filters.withinMiles} mi)` : null;
  const areaFilter = [`pathTokens:=${ROOT_AREA.name}`, near && `(leaf:false || areaLatLng:${near})`];
  const climbFilter = [
    `areaNames:=${ROOT_AREA.name}`,
    filters.types.length > 0 && `disciplines:=[${filters.types.map(fromDiscipline).join(',')}]`,
    near && `cragLatLng:${near}`,
  ];
  const ranges = rangesInUse(filters);
  const gradesOn = !!(ranges.yds || ranges.vscale);
  const climbSearch = {
    collection: 'climbs',
    q,
    query_by: 'climbName',
    filter_by: climbFilter.filter(Boolean).join(' && '),
    include_fields: 'climbUUID,climbName,grade,disciplines,areaNames',
    per_page: gradesOn ? GRADE_PAGE : LIMIT,
  };
  const [areaResult, climbResult] = await multiSearch(
    [
      {
        collection: 'areas',
        q,
        query_by: 'name',
        filter_by: areaFilter.filter(Boolean).join(' && '),
        sort_by: '_text_match:desc,totalClimbs:desc',
        per_page: 10,
      },
      climbSearch,
    ],
    signal,
  );

  const areas = (q === '*' ? [] : areaResult.hits ?? []).map(({ document }) => {
    const a = document as TsArea;
    return {
      kind: 'area' as const,
      uuid: a.areaUUID,
      name: displayName(a.name),
      totalClimbs: a.totalClimbs,
      isLeaf: a.leaf === true,
      path: a.pathTokens.slice(0, -1).map(displayName),
    };
  });

  // The climbs collection has some duplicate documents for the same climb.
  const seen = new Set<string>();
  const climbs: SearchResults['climbs'] = [];
  let topClimb: number | null = null;
  const take = (hits: TsHit[] = []) => {
    for (const { document, text_match } of hits) {
      const c = document as TsClimb;
      if (climbs.length >= LIMIT || seen.has(c.climbUUID)) continue;
      seen.add(c.climbUUID);
      const disciplines = c.disciplines.map(toDiscipline);
      const grade = gradeFromText(c.grade);
      // The general filter leaves grades it cannot compare visible. A typed grade must match.
      if (q === '*' && !gradeSpan(grade)) continue;
      if (!matchesClimb({ grade, disciplines }, filters)) continue;
      topClimb ??= text_match;
      climbs.push({ kind: 'climb', uuid: c.climbUUID, name: displayName(c.climbName), grade, disciplines, path: c.areaNames.map(displayName) });
    }
  };
  take(climbResult.hits);

  // A narrow grade range on a common name can have no matches in the first page, so check further down.
  const found = climbResult.found ?? 0;
  let checked = gradesOn ? GRADE_PAGE : found;
  if (gradesOn && climbs.length < LIMIT && found > GRADE_PAGE) {
    const pages = Math.min(GRADE_PAGES, Math.ceil(found / GRADE_PAGE));
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => multiSearch([{ ...climbSearch, page: i + 2 }], signal)),
    );
    for (const [result] of rest) take(result.hits);
    checked = pages * GRADE_PAGE;
  }
  const partial = climbs.length < LIMIT && found > checked;

  // Areas go first when one matches the query exactly ("logan" → Logan Canyon).
  // Otherwise the better top hit wins ("hooked" → the route Hooked, not the area Mount Hooker).
  const topArea = areaResult.hits?.[0];
  const exactArea = topArea?.text_match_info?.typo_prefix_score === 0;
  const areasWin = areas.length > 0 && !!topArea && (exactArea || topArea.text_match >= (topClimb ?? 0));
  return { areas, climbs, best: areasWin ? 'areas' : 'climbs', partial };
}

async function multiSearch(searches: object[], signal?: AbortSignal) {
  const res = await fetch(`${TYPESENSE_URL}/multi_search`, {
    method: 'POST',
    headers: { 'X-TYPESENSE-API-KEY': TYPESENSE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ searches }),
    signal,
  });
  if (!res.ok) throw new Error(`Typesense returned HTTP ${res.status}`);
  const { results } = (await res.json()) as TsResponse;
  const failed = results.find((r) => r.error);
  if (failed) throw new Error(failed.error);
  return results;
}

function toDiscipline(d: string): Discipline {
  if (d === 'bouldering') return 'boulder';
  if (d === 'deepwatersolo') return 'dws';
  return d as Discipline;
}

function fromDiscipline(d: Discipline): string {
  if (d === 'boulder') return 'bouldering';
  if (d === 'dws') return 'deepwatersolo';
  return d;
}

async function searchAreasGraphql(q: string, signal?: AbortSignal) {
  // OpenBeta builds a regex from `match`, so escape anything special.
  const match = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const { areas } = await gql<{
    areas: { uuid: string; area_name: string; totalClimbs: number; pathTokens: string[]; metadata: { leaf: boolean | null } | null }[];
  }>(
    `query Search($match: String!) {
      areas(filter: { area_name: { match: $match } }, limit: 20) {
        uuid area_name totalClimbs pathTokens metadata { leaf }
      }
    }`,
    { match },
    signal,
  );
  return areas
    .filter((a) => a.pathTokens[0] === ROOT_AREA.name)
    .map((a) => ({
      kind: 'area' as const,
      uuid: a.uuid,
      name: displayName(a.area_name),
      totalClimbs: a.totalClimbs,
      isLeaf: a.metadata?.leaf ?? false,
      path: a.pathTokens.slice(0, -1).map(displayName),
    }));
}
