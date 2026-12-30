-- Keep the spelling the climber chose. Two accounts still cannot have
-- the same name with different capitalization.
alter table public.profiles drop constraint profiles_username_format;
alter table public.profiles add constraint profiles_username_format
  check (username ~ '^[A-Za-z0-9_]{3,20}$');

create unique index profiles_username_folded on public.profiles (lower(username));
drop index public.profiles_username;

create or replace function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
begin
  begin
    insert into public.profiles (id, username) values (new.id, wanted);
  exception when unique_violation or check_violation then
    insert into public.profiles (id) values (new.id);
  end;
  return new;
end;
$$;

create or replace function public.username_available(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select name ~ '^[A-Za-z0-9_]{3,20}$'
    and not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;
