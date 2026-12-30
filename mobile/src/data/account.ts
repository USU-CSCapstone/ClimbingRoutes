// The bigger things an account can do to itself from Settings: change its
// email, and delete itself.
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { Profile } from '@/core/database';
import { useUserId } from '@/data/auth';
import { forgetGuide } from '@/data/guide-prefs';
import { supabase } from '@/data/supabase';

/**
 * Asks to change the account's email. Resolves to `confirm: true` when the
 * project wants the new address confirmed first: the change only happens once
 * the link it emails is opened, and until then the old address still signs in.
 */
export function useChangeEmail() {
  return useMutation({
    mutationFn: async (email: string) => {
      const wanted = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.updateUser({ email: wanted });
      if (error) {
        if (/already been registered|already registered|already exists/i.test(error.message)) {
          throw new Error('That email already has an account.');
        }
        if (/valid email|invalid/i.test(error.message)) throw new Error('That doesn’t look like an email address.');
        if (/rate limit|too many requests/i.test(error.message)) throw new Error('Too many tries. Wait a minute, then try again.');
        throw new Error(`Couldn't change your email: ${error.message}`);
      }
      return { confirm: data.user.email?.toLowerCase() !== wanted };
    },
  });
}

/**
 * Deletes the signed-in account for good: its profile, climbed and saved
 * routes and scan history go with it (the database does that), and this
 * device is signed out. The profile photo's file is removed first, because the
 * database can't delete files. Walls already made from its scans stay.
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const userId = useUserId();
  return useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error('Sign in first.');
      const photo = queryClient.getQueryData<Profile>(['profile', userId])?.avatar_path;
      // Best effort: a photo left behind is still only readable by an account that no longer exists.
      if (photo) await supabase.storage.from('avatars').remove([photo]);

      const { error } = await supabase.rpc('delete_account');
      if (error) {
        // PostgREST's code for a function it can't find: the migration that adds it isn't applied.
        if (error.code === 'PGRST202') throw new Error('Deleting accounts isn’t set up on the server yet.');
        throw new Error(`Couldn't delete your account: ${error.message}`);
      }
      // The server has already forgotten the session; this clears it from the device.
      await supabase.auth.signOut({ scope: 'local' });
    },
    onSuccess: () => {
      if (userId) forgetGuide(userId);
      queryClient.removeQueries({ queryKey: ['guide'] });
      for (const queryKey of [['profile'], ['saved-routes'], ['climbed-routes'], ['my-captures'], ['avatar-url']]) {
        queryClient.removeQueries({ queryKey });
      }
    },
  });
}
