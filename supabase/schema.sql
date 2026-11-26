create table if not exists public.shared_state (
  id text primary key check (id = 'venues'),
  venues jsonb not null default '[]'::jsonb check (jsonb_typeof(venues) = 'array'),
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

alter table public.shared_state enable row level security;
revoke all on table public.shared_state from public, anon, authenticated;
grant select on table public.shared_state to anon, authenticated;

drop policy if exists "Authenticated users can read shared venues" on public.shared_state;
drop policy if exists "Allowlisted users can read shared venues" on public.shared_state;
drop policy if exists "Anyone can read shared venues" on public.shared_state;
create policy "Anyone can read shared venues"
  on public.shared_state
  for select
  to anon, authenticated
  using (true);

drop function if exists public.save_shared_venues(bigint, jsonb);
drop function if exists public.can_access_shared_state();
drop table if exists public.app_access;

insert into public.shared_state (id, venues, revision)
values ('venues', '[]'::jsonb, 0)
on conflict (id) do nothing;

create or replace function public.save_shared_venues(expected_revision bigint, new_venues jsonb)
returns table (venues jsonb, revision bigint, updated_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new_venues is null or jsonb_typeof(new_venues) <> 'array' then
    raise exception 'Venue data must be a JSON array' using errcode = '22023';
  end if;
  if jsonb_array_length(new_venues) > 500 then
    raise exception 'Too many venues' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(new_venues) as item(value)
    where jsonb_typeof(item.value) <> 'object'
      or nullif(btrim(item.value ->> 'id'), '') is null
      or nullif(btrim(item.value ->> 'name'), '') is null
  ) then
    raise exception 'Every venue needs an id and name' using errcode = '22023';
  end if;
  if (
    select count(*) <> count(distinct item.value ->> 'id')
    from jsonb_array_elements(new_venues) as item(value)
  ) then
    raise exception 'Venue ids must be unique' using errcode = '22023';
  end if;

  update public.shared_state as current_state
  set venues = new_venues,
      revision = current_state.revision + 1,
      updated_at = pg_catalog.now()
  where current_state.id = 'venues'
    and current_state.revision = expected_revision
  returning current_state.venues, current_state.revision, current_state.updated_at
  into venues, revision, updated_at;

  if not found then
    raise exception 'Concurrent update detected' using errcode = 'PT409';
  end if;

  return next;
end;
$function$;

revoke all on function public.save_shared_venues(bigint, jsonb) from public, anon, authenticated;
grant execute on function public.save_shared_venues(bigint, jsonb) to anon, authenticated;
