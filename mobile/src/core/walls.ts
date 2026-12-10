// A wall's routes joined with the lines drawn on its published model, and the
// team's own name and description for a wall laid over OpenBeta's.
import { gradeFromText } from './grades';
import type { DrawnLine } from './models';
import type { Area, ClimbSummary, Discipline, Grade, GradeSystem, Uuid } from './types';

/** The team's own text for a wall. A null field means OpenBeta's is shown. */
export interface WallDetails {
  name: string | null;
  description: string | null;
}

/** The longest name and description the database takes. */
export const WALL_NAME_MAX = 200;
export const WALL_DESCRIPTION_MAX = 4000;

/** The area as the app shows it: the team's name and description where they have one, OpenBeta's otherwise. */
export function withWallDetails<T extends Pick<Area, 'name' | 'description'>>(area: T, details: WallDetails | undefined): T {
  if (!details) return area;
  return { ...area, name: details.name || area.name, description: details.description || area.description };
}

/**
 * What to store for a wall, from what the moderator typed. A field left empty
 * or the same as OpenBeta's isn't stored, so OpenBeta's later edits still come
 * through. Null when nothing differs: the wall needs no row at all.
 */
export function wallDetailsToStore(typed: { name: string; description: string }, openBeta: Pick<Area, 'name' | 'description'>): WallDetails | null {
  const name = typed.name.trim();
  const description = typed.description.trim();
  const details = {
    name: name && name !== openBeta.name.trim() ? name : null,
    description: description && description !== (openBeta.description ?? '').trim() ? description : null,
  };
  return details.name == null && details.description == null ? null : details;
}

export interface WallRoute {
  uuid: Uuid;
  name: string;
  grade: Grade | null;
  allGrades: Partial<Record<GradeSystem, string>>;
  disciplines: Discipline[];
  fa: string | null;
  /** Place on the wall from the left, starting at 1. */
  number: number;
  /** The line drawn on the model, or null if the route hasn't been drawn. */
  line: Pick<DrawnLine, 'points' | 'normals'> | null;
}

/**
 * The wall's routes in OpenBeta's left-to-right order, each with its drawn
 * line. Lines for routes OpenBeta no longer lists go at the end.
 */
export function wallRoutes(climbs: ClimbSummary[], saved: DrawnLine[]): WallRoute[] {
  const lines = new Map(saved.map((s) => [s.climbUuid, s]));
  const listed = new Set(climbs.map((c) => c.uuid));
  const routes = [
    ...climbs.map((c) => ({ ...c, line: lines.get(c.uuid) ?? null })),
    ...saved
      .filter((s) => !listed.has(s.climbUuid))
      .map((s) => {
        const grade = gradeFromText(s.grade);
        return {
          uuid: s.climbUuid,
          name: s.name,
          grade,
          allGrades: grade ? { [grade.system]: grade.text } : {},
          disciplines: [],
          fa: null,
          line: s,
        };
      }),
  ];
  return routes.map((r, i) => ({
    uuid: r.uuid,
    name: r.name,
    grade: r.grade,
    allGrades: r.allGrades,
    disciplines: r.disciplines,
    fa: r.fa,
    number: i + 1,
    line: r.line && { points: r.line.points, normals: r.line.normals },
  }));
}
