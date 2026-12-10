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

/** Models waiting for review, newest first. */
export function useReviewQueue() {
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
    // New models arrive whenever the team PC finishes one.
    staleTime: 30 * 1000,
  });
}

export interface PublishedWall {
  /** The wall's newest published version. */
  model: WallModel;
  /** Null while OpenBeta's answer is on its way, or if it has no such wall. */
  name: string | null;
  /** Routes with a line on that version, out of `total`. Null until the routes are known. */
  drawn: number | null;
  total: number | null;
}

/**
 * Every wall with a published model, by name, for the moderator to reopen and
 * fix its lines or text. Each wall is listed at its newest published version,
 * even when a newer one waits in the queue: the published one is what climbers see.
 */
export function usePublishedWallList() {
  const query = useQuery({
    queryKey: ['published-wall-list'],
    queryFn: async ({ signal }): Promise<{ model: WallModel; lineClimbs: Uuid[] }[]> => {
      const models = await supabase
        .from('wall_models')
        .select()
        .eq('status', 'published')
        .order('version', { ascending: false })
        .abortSignal(signal);
      if (models.error) throw new Error(`Couldn't load the published walls: ${models.error.message}`);
      // Newest first, so the first row seen for a wall is the one to keep.
      const latest = new Map<Uuid, WallModel>();
      for (const m of models.data) if (!latest.has(m.wall_uuid)) latest.set(m.wall_uuid, m);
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
        lineClimbs: lines.data.filter((l) => l.wall_model_id === model.id).map((l) => l.climb_uuid),
      }));
    },
    staleTime: 30 * 1000,
  });
  const areas = useAreas((query.data ?? []).map((w) => w.model.wall_uuid));
  const walls: PublishedWall[] = (query.data ?? []).map(({ model, lineClimbs }, i) => {
    const area = areas[i];
    if (!area) return { model, name: null, drawn: null, total: null };
    // Counted as the review page counts them: a line for a route OpenBeta dropped is still a route there.
    const listed = new Set(area.climbs.map((c) => c.uuid));
    const total = area.climbs.length + lineClimbs.filter((uuid) => !listed.has(uuid)).length;
    return { model, name: area.name, drawn: lineClimbs.length, total };
  });
  // Walls whose name isn't known yet go last, rather than jumping around as names arrive.
  walls.sort((a, b) => (a.name == null ? (b.name == null ? 0 : 1) : b.name == null ? -1 : a.name.localeCompare(b.name)));
  return { walls: query.data ? walls : undefined, isPending: query.isPending, error: query.error };
}

/** The server's cap on rows in one response (max_rows in supabase/config.toml). */
const STATS_PAGE = 1000;

/**
 * What the moderator account has done, for its Profile: models it approved and
 * route lines it drew. A route counts once per wall, however many versions
 * carry its line: cleaning up a model copies every line to the new version
 * under the account that cleaned it, and a copy isn't a line drawn.
 */
export function useModeratorStats(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['moderator-stats', userId],
    queryFn: async ({ signal }): Promise<{ models: number; lines: number }> => {
      // The reviewer is recorded on a rejection too, so ask for published ones only.
      const models = await supabase
        .from('wall_models')
        .select('id', { count: 'exact', head: true })
        .eq('reviewed_by', userId)
        .eq('status', 'published')
        .abortSignal(signal);
      if (models.error) throw new Error(`Couldn't count the models: ${models.error.message}`);
      // A response holds at most 1000 rows, so read the lines a page at a time.
      const routes = new Set<string>();
      for (let from = 0; ; from += STATS_PAGE) {
        const lines = await supabase
          .from('route_lines')
          .select('climb_uuid, wall_models!inner(wall_uuid)')
          .eq('created_by', userId)
          // A fixed order, so no row is skipped or read twice between pages.
          .order('id')
          .range(from, from + STATS_PAGE - 1)
          .abortSignal(signal);
        if (lines.error) throw new Error(`Couldn't count the route lines: ${lines.error.message}`);
        for (const l of lines.data) routes.add(`${l.wall_models.wall_uuid}/${l.climb_uuid}`);
        if (lines.data.length < STATS_PAGE) break;
      }
      return { models: models.count ?? 0, lines: routes.size };
    },
    enabled,
    staleTime: 30 * 1000,
  });
}

/**
 * Saves the team's own name and description for a wall, or removes them when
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
    // Waits for the new names, so the form closes onto the name just saved.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WALL_DETAILS_KEY }),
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
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

/**
 * Publishes a model: copies its file from the private review bucket to the
 * public models bucket, then marks it published, which the database only
 * allows once the file is there. If publishing fails, the copy is removed, so
 * an unapproved file never stays public. The review copy goes last, to free
 * storage. The app shows the new version within a few minutes.
 */
export function useApproveModel(model: WallModel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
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
    },
    onSettled: () => refreshModels(queryClient, model),
  });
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

/** The version number a cleaned-up copy of this wall's model would get: one past the newest, in any status. */
export function useNextModelVersion(wallUuid: Uuid, enabled: boolean) {
  return useQuery({
    queryKey: ['next-model-version', wallUuid],
    queryFn: ({ signal }) => nextVersion(wallUuid, signal),
    enabled,
    // The team PC can add a version at any time.
    staleTime: 0,
  });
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

/**
 * Saves a cleaned-up copy of a model as the wall's next version, waiting for
 * review, with every route line copied over. Cleaning only removes triangles,
 * so the lines' points are still on the rock. The model it was made from is
 * left alone: a published file can never change, because phones keep each
 * version for good.
 *
 * The file is downloaded again and trimmed here, from the plain list of what
 * was marked, and is only saved if that removes exactly as many triangles as
 * the screen showed. If a later step fails, the earlier ones are taken back.
 */
export function useSaveCleanedModel(model: WallModel) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ edit, removed }: { edit: CleanUpEdit; removed: number }): Promise<WallModel> => {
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
          // Deleting the model deletes any lines that did get copied.
          const undone = await supabase.from('wall_models').delete().eq('id', added.id);
          // This save's row held the number, so the file is the one it uploaded. If the row is still
          // there, the file stays with it, so the model can still be opened and rejected.
          if (!undone.error) await supabase.storage.from('review').remove([path]);
          throw new Error(`Couldn't copy the route lines, so nothing was saved: ${copied.error.message}`);
        }
      }
      return added;
    },
    onSuccess: () => {
      for (const queryKey of [['review-queue'], ['next-model-version', model.wall_uuid], ['moderator-stats']]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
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
