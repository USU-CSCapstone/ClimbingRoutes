// What the moderator reviews: models the team PC made, waiting in the review
// bucket. Row-level security only shows them to the moderator account.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { WallModel } from '@/core/database';
import { type CleanUpEdit, trimGlb } from '@/core/glb-trim';
import { type DrawnLine, modelUrl, type Vec3 } from '@/core/models';
import type { Uuid } from '@/core/types';
import type { WallDetails } from '@/core/walls';
import { useAreas } from '@/data/queries';
import { supabase } from '@/data/supabase';
import { WALL_DETAILS_KEY } from '@/data/wall-details';

/** Models waiting for review, newest first. `enabled` is false for an account that isn't the moderator's. */
export function useReviewQueue(enabled = true) {
  return useQuery({
    queryKey: ['review-queue'],
    queryFn: async ({ signal }): Promise<WallModel[]> => {
      const { data, error } = await supabase
        .from('wall_models')
        .select()
        .eq('status', 'needs_review')
        .order('created_at', { ascending: false })
        .abortSignal(signal);
      if (error) throw new Error(`Couldn't load the review queue: ${error.message}`);
      return data;
    },
    enabled,
    // New models arrive whenever the team PC finishes one.
    staleTime: 30 * 1000,
  });
}

export interface PublishedWall {
  /** The wall's newest published version. Older ones were replaced by a clean-up. */
  model: WallModel;
  /** When the wall's first version was published. A clean-up doesn't move it. */
  firstPublished: string | null;
  /** Null while OpenBeta's answer is on its way, or if it has no such wall. */
  name: string | null;
  /** Routes with a line on that version, out of `total`. Null until the routes are known. */
  drawn: number | null;
  total: number | null;
}

/**
 * Every wall with a published model, by name, for the moderator to reopen and
 * fix its lines or text. Each wall is listed once, at its newest published
 * version, even when a newer one waits in the queue: the published one is what
 * climbers see.
 */
export function usePublishedWallList() {
  const query = useQuery({
    queryKey: ['published-wall-list'],
    queryFn: async ({ signal }): Promise<{ model: WallModel; firstPublished: string | null; lineClimbs: Uuid[] }[]> => {
      const models = await supabase
        .from('wall_models')
        .select()
        .eq('status', 'published')
        .order('version', { ascending: false })
        .abortSignal(signal);
      if (models.error) throw new Error(`Couldn't load the published walls: ${models.error.message}`);
      // Newest first, so the first row seen for a wall is the one to keep.
      const latest = new Map<Uuid, WallModel>();
      const first = new Map<Uuid, string>();
      for (const m of models.data) {
        if (!latest.has(m.wall_uuid)) latest.set(m.wall_uuid, m);
        const seen = first.get(m.wall_uuid);
        if (m.reviewed_at && (!seen || m.reviewed_at < seen)) first.set(m.wall_uuid, m.reviewed_at);
      }
      const kept = [...latest.values()];
      if (!kept.length) return [];
      const lines = await supabase
        .from('route_lines')
        .select('wall_model_id, climb_uuid')
        .in('wall_model_id', kept.map((m) => m.id))
        .abortSignal(signal);
      if (lines.error) throw new Error(`Couldn't load the published walls: ${lines.error.message}`);
      return kept.map((model) => ({
        model,
        firstPublished: first.get(model.wall_uuid) ?? null,
        lineClimbs: lines.data.filter((l) => l.wall_model_id === model.id).map((l) => l.climb_uuid),
      }));
    },
    staleTime: 30 * 1000,
  });
  const areas = useAreas((query.data ?? []).map((w) => w.model.wall_uuid));
  const walls: PublishedWall[] = (query.data ?? []).map(({ model, firstPublished, lineClimbs }, i) => {
    const area = areas[i];
    if (!area) return { model, firstPublished, name: null, drawn: null, total: null };
    // Counted as the review page counts them: a line for a route OpenBeta dropped is still a route there.
    const listed = new Set(area.climbs.map((c) => c.uuid));
    const total = area.climbs.length + lineClimbs.filter((uuid) => !listed.has(uuid)).length;
    return { model, firstPublished, name: area.name, drawn: lineClimbs.length, total };
  });
  // Walls whose name isn't known yet go last, rather than jumping around as names arrive.
  walls.sort((a, b) => (a.name == null ? (b.name == null ? 0 : 1) : b.name == null ? -1 : a.name.localeCompare(b.name)));
  return { walls: query.data ? walls : undefined, isPending: query.isPending, error: query.error, refetch: query.refetch, isFetching: query.isFetching };
}

/** The server's cap on rows in one response (max_rows in supabase/config.toml). */
const STATS_PAGE = 1000;

// The moderator's own numbers share the 'moderator-stats' key, so every change that can move one
// refreshes them all.

/**
 * When this account published each of its walls, newest first, for its
 * Profile's count and chart. A wall counts once, on the day its first version
 * was published, and only if this account published that one: a clean-up of a
 * published wall publishes a new version, but it isn't a new wall. Every
 * published version is read, as the first may be someone else's.
 */
export function useMyPublished(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['moderator-stats', 'published', userId],
    queryFn: async ({ signal }): Promise<string[]> => {
      const first = new Map<Uuid, { at: string; by: string | null }>();
      // A response holds at most 1000 rows, so read a page at a time.
      for (let from = 0; ; from += STATS_PAGE) {
        const page = await supabase
          .from('wall_models')
          .select('wall_uuid, reviewed_at, reviewed_by')
          .eq('status', 'published')
          // A fixed order, so no row is skipped or read twice between pages.
          .order('id')
          .range(from, from + STATS_PAGE - 1)
          .abortSignal(signal);
        if (page.error) throw new Error(`Couldn't load the walls you published: ${page.error.message}`);
        for (const m of page.data) {
          const seen = first.get(m.wall_uuid);
          if (m.reviewed_at && (!seen || m.reviewed_at < seen.at)) first.set(m.wall_uuid, { at: m.reviewed_at, by: m.reviewed_by });
        }
        if (page.data.length < STATS_PAGE) break;
      }
      const dates = [...first.values()].filter((f) => f.by === userId).map((f) => f.at);
      return dates.sort().reverse();
    },
    enabled,
    staleTime: 30 * 1000,
  });
}

/** One wall this account changed, for its Profile. */
export interface EditedWall {
  wallUuid: Uuid;
  /** Null while OpenBeta's answer is on its way, or if it has no such wall. */
  name: string | null;
  /** Routes with a line from this account on the wall, once each however many versions carry it. */
  lines: number;
  /** The version all of those lines are on, when that's one version that isn't published, like a model in review. */
  linesOn: number | null;
  /** When the newest of those lines was saved. */
  linesAt: string | null;
  /** When this account last saved the wall's description, if it was the last to. */
  descriptionAt: string | null;
  /** The later of the two. */
  changedAt: string;
  /** The version to open: the one with the newest line, or else the wall's newest published one. Null if there's none. */
  model: { id: string; version: number } | null;
}

type EditedRow = Omit<EditedWall, 'name'>;

/**
 * Walls this account changed, latest first: those whose description it saved
 * last, and those with a route line from it. Nothing records who made a
 * cleaned-up version, but the lines a clean-up copies do, so a clean-up
 * counts too unless the wall had no lines yet. A copied line isn't a new
 * route, so each route counts once per wall. Lines left on a published
 * version a clean-up replaced don't count: climbers no longer see them.
 *
 * The descriptions are read quietly: when they can't be, as before the table
 * is on the server, the walls come from the lines alone. It fails only when
 * neither can be read.
 */
export function useEditedWalls(userId: string, enabled: boolean) {
  const query = useQuery({
    queryKey: ['moderator-stats', 'edited', userId],
    queryFn: async ({ signal }): Promise<EditedRow[]> => {
      const [lines, details] = await Promise.all([readMyLines(userId, signal), readMyDescriptions(userId, signal)]);
      if (!lines.data && !details) throw new Error(`Couldn't load the walls you changed: ${lines.error}`);
      const wallUuids = new Set([...(lines.data ?? []).map((l) => l.wallUuid), ...(details ?? []).map((d) => d.wall_uuid)]);
      const published = wallUuids.size ? await readNewestPublished([...wallUuids], signal) : new Map<Uuid, { id: string; version: number }>();
      // A published line counts only on its wall's newest published version. If that isn't known, it counts.
      const current = (line: MyLine) => !line.published || (published.get(line.wallUuid)?.id ?? line.modelId) === line.modelId;

      const walls = new Map<Uuid, { routes: Set<string>; versions: Map<number, boolean>; newest: MyLine | null; described: string | null }>();
      const wall = (uuid: Uuid) => {
        let found = walls.get(uuid);
        if (!found) walls.set(uuid, (found = { routes: new Set(), versions: new Map(), newest: null, described: null }));
        return found;
      };
      for (const line of (lines.data ?? []).filter(current)) {
        const w = wall(line.wallUuid);
        w.routes.add(line.climbUuid);
        w.versions.set(line.version, line.published);
        if (!w.newest || line.createdAt > w.newest.createdAt) w.newest = line;
      }
      for (const d of details ?? []) wall(d.wall_uuid).described = d.updated_at;

      // A wall with only a description to its name opens at its newest published version.
      const rows = [...walls].map(([wallUuid, w]): EditedRow => {
        const only = w.versions.size === 1 ? [...w.versions][0] : null;
        const linesAt = w.newest?.createdAt ?? null;
        return {
          wallUuid,
          lines: w.routes.size,
          linesOn: only && !only[1] ? only[0] : null,
          linesAt,
          descriptionAt: w.described,
          changedAt: [linesAt, w.described].filter((t): t is string => t != null).sort().at(-1)!,
          model: w.newest ? { id: w.newest.modelId, version: w.newest.version } : (published.get(wallUuid) ?? null),
        };
      });
      return rows.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
    },
    enabled,
    staleTime: 30 * 1000,
  });
  const areas = useAreas((query.data ?? []).map((w) => w.wallUuid));
  const walls = query.data?.map((w, i): EditedWall => ({ ...w, name: areas[i]?.name ?? null }));
  return { walls, error: query.error, refetch: query.refetch, isFetching: query.isFetching };
}

interface MyLine {
  wallUuid: Uuid;
  climbUuid: string;
  modelId: string;
  version: number;
  published: boolean;
  createdAt: string;
}

/** Every route line this account saved, with the version it's on. */
async function readMyLines(userId: string, signal: AbortSignal): Promise<{ data: MyLine[] | null; error?: string }> {
  const found: MyLine[] = [];
  for (let from = 0; ; from += STATS_PAGE) {
    const page = await supabase
      .from('route_lines')
      .select('climb_uuid, created_at, wall_model_id, wall_models!inner(wall_uuid, version, status)')
      .eq('created_by', userId)
      .order('id')
      .range(from, from + STATS_PAGE - 1)
      .abortSignal(signal);
    if (page.error) return { data: null, error: page.error.message };
    for (const l of page.data) {
      found.push({
        wallUuid: l.wall_models.wall_uuid,
        climbUuid: l.climb_uuid,
        modelId: l.wall_model_id,
        version: l.wall_models.version,
        published: l.wall_models.status === 'published',
        createdAt: l.created_at,
      });
    }
    if (page.data.length < STATS_PAGE) return { data: found };
  }
}

/** Walls whose description this account saved last, and when. Null if they couldn't be read. */
async function readMyDescriptions(userId: string, signal: AbortSignal) {
  const { data, error } = await supabase
    .from('wall_details')
    .select('wall_uuid, updated_at')
    .eq('updated_by', userId)
    .abortSignal(signal);
  return error ? null : data;
}

/** Each wall's newest published version. A wall missing from the answer, or all of them if it fails, has none to open. */
async function readNewestPublished(wallUuids: Uuid[], signal: AbortSignal) {
  const newest = new Map<Uuid, { id: string; version: number }>();
  const { data } = await supabase
    .from('wall_models')
    .select('id, wall_uuid, version')
    .eq('status', 'published')
    .in('wall_uuid', wallUuids)
    .order('version', { ascending: false })
    .abortSignal(signal);
  for (const m of data ?? []) if (!newest.has(m.wall_uuid)) newest.set(m.wall_uuid, { id: m.id, version: m.version });
  return newest;
}

/**
 * Saves the team's own description for a wall, or removes it when
 * `details` is null, which puts the wall back on OpenBeta's. Like a route
 * line, it updates or inserts rather than upserting, because an upsert would
 * need permission to change the row's wall.
 */
export function useSaveWallDetails(wallUuid: Uuid) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (details: WallDetails | null) => {
      if (!details) {
        const { error } = await supabase.from('wall_details').delete().eq('wall_uuid', wallUuid);
        if (error) throw new Error(`Couldn't go back to OpenBeta's: ${error.message}`);
        return;
      }
      const updated = await supabase.from('wall_details').update(details).eq('wall_uuid', wallUuid).select('wall_uuid');
      if (updated.error) throw new Error(`Couldn't save the wall: ${updated.error.message}`);
      if (updated.data.length) return;
      const { error } = await supabase.from('wall_details').insert({ wall_uuid: wallUuid, ...details });
      if (error) throw new Error(`Couldn't save the wall: ${error.message}`);
    },
    // Waits for the new text, so the form closes onto the description just saved.
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['moderator-stats'] });
      return queryClient.invalidateQueries({ queryKey: WALL_DETAILS_KEY });
    },
  });
}

/** One model, in any status, for its review page. Null if it doesn't exist or this account can't see it. */
export function useWallModel(id: string) {
  return useQuery({
    queryKey: ['wall-model', id],
    queryFn: async ({ signal }): Promise<WallModel | null> => {
      const { data, error } = await supabase.from('wall_models').select().eq('id', id).abortSignal(signal).maybeSingle();
      if (error) throw new Error(`Couldn't load the model: ${error.message}`);
      return data;
    },
    staleTime: 0,
  });
}

/** Signed links to unpublished files last this long, longer than a review takes. */
const SIGNED_SECONDS = 60 * 60;

/**
 * Where to load the model's file from: a signed link into the private review
 * bucket while it waits, or its public URL once published. Null once rejected,
 * when the file is removed.
 */
export function useModelFileUrl(model: WallModel) {
  return useQuery({
    queryKey: ['model-file-url', model.id, model.status],
    queryFn: async (): Promise<string | null> => {
      if (model.status === 'published') return modelUrl(model.glb_path);
      if (model.status === 'rejected') return null;
      const { data, error } = await supabase.storage.from('review').createSignedUrl(model.glb_path, SIGNED_SECONDS);
      if (error) throw new Error(`Couldn't open the model file: ${error.message}`);
      return data.signedUrl;
    },
    // The viewer reloads whenever the URL changes, so keep the first link. It's only read when the
    // model loads; after an hour, retrying the load fetches a new one.
    staleTime: Infinity,
  });
}

/**
 * Saves one route's line on a model version, replacing any saved before. It
 * updates or inserts rather than upserting, because an upsert would also need
 * permission to change the row's model and route, which nobody has.
 */
export function useSaveRouteLine(modelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (line: DrawnLine) => {
      const values = { name: line.name, grade: line.grade, points: round(line.points), normals: round(line.normals) };
      const { data: existing, error: findError } = await supabase
        .from('route_lines')
        .select('id')
        .eq('wall_model_id', modelId)
        .eq('climb_uuid', line.climbUuid)
        .maybeSingle();
      if (findError) throw new Error(`Couldn't save the line: ${findError.message}`);
      const { error } = existing
        ? await supabase.from('route_lines').update(values).eq('id', existing.id)
        : await supabase.from('route_lines').insert({ wall_model_id: modelId, climb_uuid: line.climbUuid, ...values });
      if (error) throw new Error(`Couldn't save the line: ${error.message}`);
    },
    onSuccess: () => refreshLines(queryClient, modelId),
  });
}

/** Deletes one route's saved line from a model version. */
export function useDeleteRouteLine(modelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (climbUuid: string) => {
      const { error } = await supabase.from('route_lines').delete().eq('wall_model_id', modelId).eq('climb_uuid', climbUuid);
      if (error) throw new Error(`Couldn't delete the line: ${error.message}`);
    },
    onSuccess: () => refreshLines(queryClient, modelId),
  });
}

/** After a line is saved or deleted: the lines themselves, and the counts made from them. */
function refreshLines(queryClient: ReturnType<typeof useQueryClient>, modelId: string) {
  void queryClient.invalidateQueries({ queryKey: ['published-wall-list'] });
  void queryClient.invalidateQueries({ queryKey: ['moderator-stats'] });
  return queryClient.invalidateQueries({ queryKey: ['route-lines', modelId] });
}

/** After a decision, everything that lists or shows models is out of date. */
function refreshModels(queryClient: ReturnType<typeof useQueryClient>, model: WallModel) {
  for (const queryKey of [
    ['review-queue'],
    ['wall-model', model.id],
    ['model-file-url', model.id],
    ['published-walls'],
    ['published-wall-list'],
    ['moderator-stats'],
    ['latest-model', model.wall_uuid],
    ['newer-versions', model.wall_uuid],
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

/**
 * Publishes a model from its review page. The app shows the new version
 * within a few minutes. Checked first, as the page did, for a newer published
 * version that would keep climbers from seeing it.
 */
export function useApproveModel(model: WallModel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const blocked = await versionBlock(model, 'approve', null);
      if (blocked) throw new Error(`${blocked} Nothing was changed.`);
      await publish(model);
    },
    onSettled: () => refreshModels(queryClient, model),
  });
}

/**
 * Publishes a model: copies its file from the private review bucket to the
 * public models bucket, then marks it published, which the database only
 * allows once the file is there. If publishing fails, the copy is removed, so
 * an unapproved file never stays public. The review copy goes last, to free
 * storage. Approving a model and saving a clean-up of a published one both
 * publish this way.
 */
async function publish(model: WallModel) {
  const copied = await supabase.storage
    .from('review')
    .copy(model.glb_path, model.glb_path, { destinationBucket: 'models' });
  // Already there from an approval that failed after copying: it's the same file.
  if (copied.error && !/exists/i.test(copied.error.message)) {
    throw new Error(`Couldn't copy the model to the public bucket: ${copied.error.message}`);
  }
  const { error } = await supabase.from('wall_models').update({ status: 'published' }).eq('id', model.id);
  if (error) {
    await supabase.storage.from('models').remove([model.glb_path]);
    throw new Error(`Couldn't publish the model: ${error.message}`);
  }
  await supabase.storage.from('review').remove([model.glb_path]);
}

/**
 * Rejects a model with a note, and removes its file from the review bucket.
 * The note is for the team and for whoever scanned the wall, whose Profile
 * shows it as why their scan wasn't used.
 */
export function useRejectModel(model: WallModel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (note: string) => {
      const { error } = await supabase
        .from('wall_models')
        .update({ status: 'rejected', review_note: note.trim() || null })
        .eq('id', model.id);
      if (error) throw new Error(`Couldn't reject the model: ${error.message}`);
      await supabase.storage.from('review').remove([model.glb_path]);
    },
    onSettled: () => refreshModels(queryClient, model),
  });
}

/** The version number a cleaned-up model would get: one past the wall's newest, in any status. */
export function useNextModelVersion(wallUuid: Uuid, enabled: boolean) {
  return useQuery({
    queryKey: ['next-model-version', wallUuid],
    queryFn: ({ signal }) => nextVersion(wallUuid, signal),
    enabled,
    // The team PC can add a version at any time.
    staleTime: 0,
  });
}

/** What a newer version of the wall stops: cleaning up a published model, or approving a waiting one. */
export type VersionBlock = 'clean-up' | 'approve';

/**
 * Why this model can't be cleaned up or approved, or null when it can.
 * Climbers get a wall's newest published version, so:
 * - A published model's clean-up becomes the wall's newest version. Any newer
 *   version that isn't rejected blocks it: a waiting one would do nothing for
 *   climbers once approved, and a published one is the one to clean. An
 *   unpublished model is never blocked, as its clean-up takes its place.
 * - Approving a waiting model does nothing for climbers when a newer version
 *   is already published. A newer one that only waits doesn't block it: its
 *   own approval later takes over.
 * Refreshed with every decision and clean-up, through refreshModels.
 */
export function useVersionBlock(model: WallModel, kind: VersionBlock, enabled: boolean) {
  return useQuery({
    queryKey: ['newer-versions', model.wall_uuid, kind, model.id],
    queryFn: ({ signal }) => versionBlock(model, kind, null, signal),
    enabled,
    staleTime: 0,
  });
}

/** See useVersionBlock. `ignore` is a version that doesn't count, like the one a clean-up just added. */
async function versionBlock(model: WallModel, kind: VersionBlock, ignore: string | null, signal?: AbortSignal): Promise<string | null> {
  if (kind === 'clean-up' && model.status !== 'published') return null;
  let query = supabase
    .from('wall_models')
    .select('id, version, status')
    .eq('wall_uuid', model.wall_uuid)
    .gt('version', model.version)
    .order('version', { ascending: false });
  query = kind === 'approve' ? query.eq('status', 'published') : query.neq('status', 'rejected');
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't look up the wall's newer versions: ${error.message}`);
  const newer = data.find((m) => m.id !== ignore);
  if (!newer) return null;
  const v = `v${newer.version}`;
  if (kind === 'approve') {
    return `${v} of this wall is newer and published, so approving v${model.version} wouldn't change what climbers see. Reject this one, or open ${v} to edit it.`;
  }
  return newer.status === 'published'
    ? `${v} of this wall is newer and published, so climbers see that one. Open ${v} and clean it up instead.`
    : `${v} of this wall is waiting for review. Approve or reject it first, then clean up the newest version.`;
}

async function nextVersion(wallUuid: Uuid, signal?: AbortSignal): Promise<number> {
  let query = supabase.from('wall_models').select('version').eq('wall_uuid', wallUuid).order('version', { ascending: false }).limit(1);
  if (signal) query = query.abortSignal(signal);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't look up the wall's versions: ${error.message}`);
  return (data[0]?.version ?? 0) + 1;
}

const GLB_TYPE = 'model/gltf-binary';

/**
 * The model's file, fetched fresh. The viewer's signed link can be hours old
 * by the time a clean-up is saved, so the save doesn't use it.
 */
async function downloadModel(model: WallModel): Promise<Uint8Array> {
  if (model.status === 'published') {
    const response = await fetch(modelUrl(model.glb_path));
    if (!response.ok) throw new Error(`Couldn't download the model to clean it (HTTP ${response.status}).`);
    return new Uint8Array(await response.arrayBuffer());
  }
  const { data, error } = await supabase.storage.from('review').download(model.glb_path);
  if (error) throw new Error(`Couldn't download the model to clean it: ${error.message}`);
  return new Uint8Array(await data.arrayBuffer());
}

/** A saved clean-up: the version that replaced the model, and whether the model it replaced is still there. */
export interface CleanedModel {
  model: WallModel;
  /** True when an unpublished model couldn't be removed after its replacement was saved, so both wait for review. */
  oldKept: boolean;
}

/**
 * Saves a cleaned-up model in place of the one it was made from, with every
 * route line copied over. Cleaning only removes triangles, so the lines'
 * points are still on the rock.
 *
 * A version's file never changes, because phones keep each version for good,
 * and the database only lets a version's status change. So the clean-up is
 * saved as the wall's next version, and then takes the old one's place:
 * - A published model's clean-up is published straight away, the way Approve
 *   publishes. The old version stays published, but climbers always get a
 *   wall's newest published version, so they see the clean-up.
 * - An unpublished model is deleted, with its lines and its file, once its
 *   clean-up is safely saved. The clean-up waits for review in its place.
 *
 * The file is downloaded again and trimmed here, from the plain list of what
 * was marked, and is only saved if that removes exactly as many triangles as
 * the screen showed. If a step before the swap fails, the earlier ones are
 * taken back and the old model is left as it was.
 */
export function useSaveCleanedModel(model: WallModel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ edit, removed }: { edit: CleanUpEdit; removed: number }): Promise<CleanedModel> => {
      // Checked when the panel opened too, but a newer version can arrive since.
      const blocked = await versionBlock(model, 'clean-up', null);
      if (blocked) throw new Error(`${blocked} Nothing was saved.`);

      const trimmed = trimGlb(await downloadModel(model), edit);
      if (trimmed.before - trimmed.triangles !== removed) {
        throw new Error("The cleaned file didn't match what was marked on screen. Nothing was saved.");
      }

      const lines = await supabase
        .from('route_lines')
        .select('climb_uuid, name, grade, points, normals')
        .eq('wall_model_id', model.id);
      if (lines.error) throw new Error(`Couldn't read the route lines to copy: ${lines.error.message}`);

      const { path, added } = await addCleanedVersion(model, trimmed);

      if (lines.data.length) {
        const copied = await supabase
          .from('route_lines')
          .insert(lines.data.map((line) => ({ ...line, wall_model_id: added.id })));
        if (copied.error) {
          await undoCleanedVersion(added, path);
          throw new Error(`Couldn't copy the route lines, so nothing was saved: ${copied.error.message}`);
        }
      }

      // The team PC replaces a file whose number it thinks is free, and removes it when it then finds
      // the number taken. So before the old model goes, check the file is still this save's.
      const lost = await fileLost(path, trimmed.file.byteLength);
      if (lost) {
        await undoCleanedVersion(added, path);
        throw new Error(`${lost} Nothing was saved. Try again.`);
      }

      if (model.status === 'published') {
        // Once more right before publishing, for a version the team PC added during the save. The
        // clean-up itself is newer than the source, so it doesn't count.
        const late = await versionBlock(model, 'clean-up', added.id).catch((e: Error) => e.message);
        if (late) {
          await undoCleanedVersion(added, path);
          throw new Error(`${late} Nothing was saved.`);
        }
        try {
          await publish(added);
        } catch (e) {
          await undoCleanedVersion(added, path);
          throw new Error(`${e instanceof Error ? e.message : String(e)} Nothing was saved.`);
        }
        return { model: { ...added, status: 'published' }, oldKept: false };
      }

      // The clean-up and its lines are in, so the old model can go. Deleting it deletes its lines.
      // Nothing is deleted if it was published meanwhile, from another tab: it then stays as it is.
      const gone = await supabase.from('wall_models').delete().eq('id', model.id).select('id');
      const oldKept = gone.error != null || gone.data.length === 0;
      if (!oldKept) await supabase.storage.from('review').remove([model.glb_path]);
      return { model: added, oldKept };
    },
    // The old model's own page isn't refreshed: it's left for the new one's, and may be gone.
    onSuccess: ({ model: added }) => {
      refreshModels(queryClient, added);
      void queryClient.invalidateQueries({ queryKey: ['next-model-version', model.wall_uuid] });
    },
  });
}

/** Why the review file at `path` may not be this save's any more, or null when it's there with this save's size. */
async function fileLost(path: string, bytes: number): Promise<string | null> {
  const { data, error } = await supabase.storage.from('review').info(path);
  if (error) return `Couldn't check the cleaned file was saved: ${error.message}.`;
  return data.size === bytes ? null : 'The team PC added a model to this wall at the same moment.';
}

/**
 * Takes back a clean-up that failed after its row was added. Deleting the row
 * deletes any lines that did get copied. This save's row held the number, so
 * the file is the one it uploaded, or one the team PC is about to remove
 * anyway. If the row is still there, the file stays with it, so the model can
 * still be opened and rejected.
 */
async function undoCleanedVersion(added: WallModel, path: string) {
  const undone = await supabase.from('wall_models').delete().eq('id', added.id);
  if (!undone.error) await supabase.storage.from('review').remove([path]);
}

/** How many version numbers a save tries before giving up, when others keep taking them. */
const VERSION_TRIES = 5;
/** Postgres's error code for a duplicate key. */
const UNIQUE_VIOLATION = '23505';

/**
 * Uploads a cleaned file to review and adds its row, as the wall's next free
 * version. The team PC adds versions the same way and may pick the same
 * number at the same moment. So this never replaces a file and never removes
 * one it didn't upload: when the number or its file is taken, it moves on to
 * the next number. A file left there by a failed run is skipped, not removed,
 * which can leave a gap in the numbers.
 */
async function addCleanedVersion(model: WallModel, trimmed: { file: Uint8Array; triangles: number }) {
  const review = supabase.storage.from('review');
  const file = new Blob([trimmed.file as BlobPart], { type: GLB_TYPE });
  let skipTo = 0;
  for (let attempt = 0; attempt < VERSION_TRIES; attempt++) {
    const version = Math.max(await nextVersion(model.wall_uuid), skipTo);
    skipTo = version + 1;
    const path = `${model.wall_uuid}/v${version}.glb`;
    const uploaded = await review.upload(path, file, { contentType: GLB_TYPE });
    if (uploaded.error && /exists/i.test(uploaded.error.message)) continue;
    if (uploaded.error) throw new Error(`Couldn't upload the cleaned model: ${uploaded.error.message}`);

    const added = await supabase
      .from('wall_models')
      .insert({
        wall_uuid: model.wall_uuid,
        version,
        glb_path: path,
        bytes: trimmed.file.byteLength,
        triangles: trimmed.triangles,
        // Still made from the same scan, so whoever scanned the wall sees this version's review.
        source_capture: model.source_capture,
      })
      .select()
      .single();
    // The number was taken after this file went up. Whoever took it also wrote this path (the
    // team PC replaces files), so the file is theirs now and stays.
    if (added.error?.code === UNIQUE_VIOLATION) continue;
    if (added.error) {
      await review.remove([path]);
      throw new Error(`Couldn't add the cleaned model: ${added.error.message}`);
    }
    return { path, added: added.data };
  }
  throw new Error("Couldn't find a free version number for the cleaned model. Nothing was saved. Try again in a minute.");
}

/** To 4 decimals, as the author tool saved them. */
function round(list: Vec3[]): Vec3[] {
  return list.map((v) => v.map((n) => Math.round(n * 1e4) / 1e4) as Vec3);
}
