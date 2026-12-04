// An account's climbed and saved routes as one CSV file, for "Download my data".
import type { ClimbedRoute, SavedRoute } from './database';

/** A value as a CSV cell: quoted when it holds a comma, a quote or a line break. */
function cell(value: string | null): string {
  const text = value ?? '';
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * One row per route, climbed ones first, in a sheet any spreadsheet opens.
 * `day` is the day climbed, or the day saved.
 */
export function logbookCsv(climbed: ClimbedRoute[], saved: SavedRoute[]): string {
  const rows = [
    ['list', 'route', 'grade', 'wall', 'day', 'route id', 'wall id'],
    ...climbed.map((r) => ['climbed', r.name, r.grade, r.wall_name, r.climbed_on, r.climb_uuid, r.wall_uuid]),
    ...saved.map((r) => ['saved', r.name, r.grade, r.wall_name, r.created_at.slice(0, 10), r.climb_uuid, r.wall_uuid]),
  ];
  return rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
