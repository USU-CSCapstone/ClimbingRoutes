// The team's own names and descriptions for walls, from Supabase. Anyone can
// read them; only the moderator writes them (see data/review.ts).
import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { Uuid } from '@/core/types';
import type { WallDetails } from '@/core/walls';
import { deviceCached } from '@/data/device-cache';
import { supabase } from '@/data/supabase';

/** A changed name shows up within this long, the same wait as for a new model. */
const DETAILS_STALE_MS = 5 * 60 * 1000;

export const WALL_DETAILS_KEY = ['wall-details'];

/**
 * Every wall's own details, by wall. All of them in one request: few walls have
 * any, and one saved copy lets every wall page open with the right name when
 * there's no signal. Undefined until loaded, and if it can't be, so pages fall
 * back to OpenBeta's text rather than wait.
 */
export function useAllWallDetails(): Record<Uuid, WallDetails> | undefined {
  return useQuery({ ...ALL_DETAILS, staleTime: DETAILS_STALE_MS }).data;
}

const ALL_DETAILS = deviceCached(WALL_DETAILS_KEY, async ({ signal }): Promise<Record<Uuid, WallDetails>> => {
  const { data, error } = await supabase.from('wall_details').select('wall_uuid, name, description').abortSignal(signal);
  if (error) throw new Error(`Couldn't load the wall names: ${error.message}`);
  return Object.fromEntries(data.map((d) => [d.wall_uuid, { name: d.name, description: d.description }]));
});

/**
 * Asks the server for one wall's details right now, for the moderator's form.
 * Resolves to null when the wall has none, and throws when they can't be
 * loaded. The form must not start from a copy saved on the device or from
 * nothing: saving would then wipe details it never saw.
 */
export function useFetchWallDetails(wallUuid: Uuid): () => Promise<WallDetails | null> {
  const queryClient = useQueryClient();
  return async () => {
    // Never stale-OK and no retry: an answer now, or an error to show.
    const all = await queryClient.fetchQuery({ ...ALL_DETAILS, staleTime: 0, retry: false });
    return all[wallUuid] ?? null;
  };
}
