// The signed-in account's profile picture: a photo in the private avatars
// bucket, in the account's own folder, with its path kept on the profile; and
// the color of the letter shown when there's no photo. Only the account itself
// can read its photo, so it's shown through a link that's signed for an hour.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Profile } from '@/core/database';
import { useUserId } from '@/data/auth';
import { profilePhotoBytes } from '@/data/photo-bytes';
import { supabase } from '@/data/supabase';

const BUCKET = 'avatars';
/** The bucket's own cap. The phone's picker and the web's shrink both land far under it. */
const MAX_BYTES = 5 * 1024 * 1024;
const LINK_SECONDS = 60 * 60;

/** The colors a letter picture can have: the four route colors, a violet, and white. */
export const AVATAR_COLORS = ['#3fd0ff', '#7dff5a', '#ffb02e', '#ff5a5a', '#c9a7ff', '#ffffff'] as const;
export const DEFAULT_AVATAR_COLOR = AVATAR_COLORS[0];

/** A link the photo can be shown from, or undefined while there's no photo or it's loading. */
export function useAvatarUrl(path: string | null | undefined): string | undefined {
  const query = useQuery({
    queryKey: ['avatar-url', path],
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path!, LINK_SECONDS);
      if (error) throw new Error(`Couldn't load your photo: ${error.message}`);
      return data.signedUrl;
    },
    enabled: !!path,
    // Asked for again a little before the link runs out.
    staleTime: (LINK_SECONDS - 10 * 60) * 1000,
    gcTime: (LINK_SECONDS - 5 * 60) * 1000,
  });
  return path ? query.data : undefined;
}

/**
 * Uploads a picked photo and makes it the profile picture. Each photo gets a
 * new file name, so nothing is overwritten, and the old file is removed once
 * the profile points at the new one.
 */
export function useSetAvatar() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  return useMutation({
    mutationFn: async ({ uri, mimeType }: { uri: string; mimeType?: string }) => {
      if (!userId) throw new Error('Sign in first.');
      const { bytes, contentType } = await profilePhotoBytes(uri, mimeType);
      if (bytes.byteLength > MAX_BYTES) throw new Error('That photo is too big. Pick a smaller one, or crop it tighter.');
      const previous = queryClient.getQueryData<Profile>(['profile', userId])?.avatar_path ?? null;
      const extension = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
      const path = `${userId}/photo-${Date.now()}.${extension}`;

      const uploaded = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType });
      if (uploaded.error) throw new Error(photoMessage(uploaded.error.message));
      const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', userId);
      if (error) {
        // The profile doesn't point at it, so it would only sit there.
        await supabase.storage.from(BUCKET).remove([path]);
        throw new Error(`Couldn't save your photo: ${error.message}`);
      }
      if (previous) await supabase.storage.from(BUCKET).remove([previous]);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });
}

/** Takes the photo off the profile and deletes its file. The letter shows again. */
export function useRemoveAvatar() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Sign in first.');
      const previous = queryClient.getQueryData<Profile>(['profile', userId])?.avatar_path ?? null;
      const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', userId);
      if (error) throw new Error(`Couldn't remove your photo: ${error.message}`);
      if (previous) await supabase.storage.from(BUCKET).remove([previous]);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });
}

/** Sets the color behind the letter. Shown at once, and put back if the server refuses it. */
export function useSetAvatarColor() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  const key = ['profile', userId];
  return useMutation({
    mutationFn: async (color: string) => {
      if (!userId) throw new Error('Sign in first.');
      const { error } = await supabase.from('profiles').update({ avatar_color: color }).eq('id', userId);
      if (error) throw new Error(`Couldn't save the color: ${error.message}`);
    },
    onMutate: async (color) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Profile>(key);
      if (before) queryClient.setQueryData<Profile>(key, { ...before, avatar_color: color });
      return { before };
    },
    onError: (_error, _color, context) => queryClient.setQueryData(key, context?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });
}

function photoMessage(message: string): string {
  if (/bucket not found/i.test(message)) return 'Profile photos aren’t set up on the server yet.';
  if (/mime type|not supported/i.test(message)) return 'That kind of picture can’t be used. Try a JPEG or PNG.';
  if (/exceeded the maximum allowed size|too large/i.test(message)) return 'That photo is too big. Pick a smaller one, or crop it tighter.';
  return `Couldn't upload your photo: ${message}`;
}
