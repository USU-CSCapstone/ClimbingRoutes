-- Moderator profiles (#84): the team's own name and description for a wall, shown instead of OpenBeta's.
--
-- Who does what, on top of the earlier migrations:
--   anon, regular users  read every wall's details
--   the moderator         adds, changes and removes them
--
-- OpenBeta stays the source for everything else about a wall. A row here only overrides the fields it
-- fills in, and removing the row goes back to OpenBeta's.

create table public.wall_details (
  -- OpenBeta area uuid of the wall.
  wall_uuid uuid primary key,
  -- Null means "use OpenBeta's". A name is never empty. A description may be: the app doesn't send an
  -- empty one today, but it's allowed so "show no description" can be added without a migration.
  name text check (char_length(name) between 1 and 200),
  description text check (char_length(description) <= 4000),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  -- A row that overrides nothing would only hide that the wall is back on OpenBeta's.
  check (name is not null or description is not null)
);

-- Who last changed the row and when, stamped here so the app can't claim someone else did it.
create function public.stamp_wall_details() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.is_app_request() then
    new.updated_by := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger stamp_wall_details before insert or update on public.wall_details
  for each row execute function public.stamp_wall_details();

revoke execute on function public.stamp_wall_details from public, anon, authenticated;

alter table public.wall_details enable row level security;

revoke all on public.wall_details from anon, authenticated;

-- Only the two text columns can be written, so a row never moves to another wall.
grant select on public.wall_details to anon, authenticated;
grant insert (wall_uuid, name, description) on public.wall_details to authenticated;
grant update (name, description) on public.wall_details to authenticated;
grant delete on public.wall_details to authenticated;

create policy "read wall details" on public.wall_details for select to anon, authenticated
  using (true);
create policy "moderator writes wall details" on public.wall_details for all to authenticated
  using ((select public.is_moderator())) with check ((select public.is_moderator()));

grant select, insert, update, delete on public.wall_details to service_role;
