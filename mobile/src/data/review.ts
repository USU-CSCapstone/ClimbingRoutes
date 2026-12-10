// What the moderator reviews: models the team PC made, waiting in the review
// bucket. Row-level security only shows them to the moderator account.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { WallModel } from '@/core/database';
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

/**
 * What the moderator account has done, for its Profile: models it approved and
 * route lines it drew. A line counts for whoever first drew it, on any version.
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
      const lines = await supabase
        .from('route_lines')
        .select('id', { count: 'exact', head: true })
        .eq('created_by', userId)
        .abortSignal(signal);
      if (lines.error) throw new Error(`Couldn't count the route lines: ${lines.error.message}`);
      return { models: models.count ?? 0, lines: lines.count ?? 0 };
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

/** To 4 decimals, as the author tool saved them. */
function round(list: Vec3[]): Vec3[] {
  return list.map((v) => v.map((n) => Math.round(n * 1e4) / 1e4) as Vec3);
}
