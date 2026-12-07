-- Settings (#83): a profile photo, a color for the letter that stands in for one, and letting people
-- delete their own account.
--
-- Who does what, on top of the earlier migrations:
--   regular users    set their own photo and color; add, read and remove files in their own folder of
--                    the avatars bucket; delete their own account
--
-- Profiles stay private, so a photo is only ever read by the account it belongs to.

-- Profile photo and color

-- The photo's path inside the avatars bucket, which has to be in the account's own folder. The color
-- is for the first letter of the username, shown when there's no photo.
alter table public.profiles add column avatar_path text;
alter table public.profiles add column avatar_color text;
alter table public.profiles add constraint profiles_avatar_path_own
  check (avatar_path is null or avatar_path like id::text || '/%');
alter table public.profiles add constraint profiles_avatar_color_format
  check (avatar_color ~ '^#[0-9a-f]{6}$');

-- Still column by column, so is_moderator can't be changed through the API.
grant update (avatar_path, avatar_color) on public.profiles to authenticated;

--   avatars   private  profile photos, at <user id>/<file>; small, since the app shrinks them first
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

-- A new photo gets a new file name and the old file is removed, so nothing is ever overwritten.
create policy "read own profile photo" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "add own profile photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "remove own profile photo" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Deleting your own account
--
-- Removes the caller's auth.users row, and with it everything that hangs off it: the profile, saved
-- and climbed routes, and capture rows. Models already made from their captures stay, with
-- source_capture cleared, and so do reviews and route lines they made as a moderator. The app removes
-- the profile photo through the Storage API first, because files can't be deleted from SQL.
-- Security definer because nobody can touch auth.users through the API.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.delete_account from public, anon;
grant execute on function public.delete_account to authenticated;
