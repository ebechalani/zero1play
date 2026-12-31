-- Zero1 Play: central content management.
--
-- Only the owners of Zero1 Education sign in here. The apps never connect to this
-- database: they download signed, static releases from the public `content` bucket.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

------------------------------------------------------------------ administrators

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now()
);
comment on table public.admins is 'The super administrators. Rows are added by hand in the SQL editor, never by the app.';

-- True for a signed-in administrator. An account that has an authenticator app
-- must also have entered its code in this session.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
     and (
       coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = (select auth.uid()) and f.status = 'verified'
       )
     );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

------------------------------------------------------------------ content items

-- Every editable thing is one row: a resource, an activity, a pack, a world...
-- `data` is validated against the zod schemas by the portal and again when a
-- release is built, so the apps never see an invalid item.
create table public.content_items (
  kind text not null check (kind in (
    'resource', 'activity', 'sequence', 'mission', 'pack', 'world', 'category', 'attribute', 'tag',
    'skill', 'theme', 'template', 'curriculum', 'reward', 'collection', 'translation', 'difficulty')),
  id text not null check (id ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$'),
  version integer not null default 1 check (version >= 1),
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  in_core boolean not null default true,
  data jsonb not null check (jsonb_typeof(data) = 'object' and data ->> 'id' = id),
  name text generated always as (coalesce(data #>> '{name,en}', data #>> '{title,en}', data #>> '{name,fr}', data #>> '{title,fr}', id)) stored,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  deleted_at timestamptz,
  primary key (kind, id)
);
create index content_items_live on public.content_items (kind, status) where deleted_at is null;
create index content_items_category on public.content_items ((data ->> 'category')) where kind = 'resource' and deleted_at is null;
create index content_items_tags on public.content_items using gin ((data -> 'tags')) where kind = 'resource';

-- Every state an item ever had.
create table public.content_item_versions (
  kind text not null,
  id text not null,
  version integer not null,
  status text not null,
  in_core boolean not null,
  data jsonb not null,
  deleted boolean not null default false,
  saved_at timestamptz not null default now(),
  saved_by uuid references auth.users (id) on delete set null,
  primary key (kind, id, version),
  foreign key (kind, id) references public.content_items (kind, id) on delete cascade
);

create function private.stamp_content_item() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.version := 1;
  else
    -- The portal updates "where version = the version I started from", so a
    -- parallel edit changes no row and is reported as a conflict.
    new.kind := old.kind;
    new.id := old.id;
    new.version := old.version + 1;
  end if;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;
-- `updated_by` is not in the list: when an account is deleted, only that name goes, and nothing gets a new version.
create trigger content_items_stamp before insert or update of kind, id, version, status, in_core, data, deleted_at on public.content_items
  for each row execute function private.stamp_content_item();

------------------------------------------------------------------ files

create table public.content_files (
  hash text primary key check (hash ~ '^[a-f0-9]{64}$'),
  mime text not null check (mime in (
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'application/json',
    'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm', 'video/mp4', 'video/webm')),
  bytes bigint not null check (bytes > 0 and bytes <= 104857600),
  name text check (char_length(name) <= 200),
  width numeric,
  height numeric,
  duration_ms numeric,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null default auth.uid()
);

------------------------------------------------------------------ releases

create table public.releases (
  release integer primary key check (release >= 1),
  channel text not null default 'stable',
  title jsonb not null default '{}',
  notes jsonb not null default '{}',
  manifest_hash text not null check (manifest_hash ~ '^[a-f0-9]{64}$'),
  manifest jsonb not null,
  restored_from integer references public.releases (release),
  published_at timestamptz not null default now(),
  published_by uuid references auth.users (id) on delete set null
);
comment on table public.releases is 'Written by the publish function only. A release is never changed or deleted.';

------------------------------------------------------------------ audit log

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  action text not null,
  kind text,
  item_id text,
  detail text check (char_length(detail) <= 1000)
);
create index audit_log_recent on public.audit_log (at desc);

create function private.record_content_item() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  what text;
begin
  insert into public.content_item_versions (kind, id, version, status, in_core, data, deleted, saved_by)
  values (new.kind, new.id, new.version, new.status, new.in_core, new.data, new.deleted_at is not null, new.updated_by);
  what := case
    when tg_op = 'INSERT' then 'create'
    when new.deleted_at is not null and old.deleted_at is null then 'remove'
    when new.deleted_at is null and old.deleted_at is not null then 'restore'
    else 'update'
  end;
  insert into public.audit_log (user_id, action, kind, item_id, detail)
  values (new.updated_by, what, new.kind, new.id, 'version ' || new.version);
  return null;
end;
$$;
create trigger content_items_record after insert or update of kind, id, version, status, in_core, data, deleted_at on public.content_items
  for each row execute function private.record_content_item();

create function private.record_content_file() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.audit_log (user_id, action, item_id, detail)
  values (new.created_by, 'upload', new.hash, left(coalesce(new.name, new.mime), 1000));
  return null;
end;
$$;
create trigger content_files_record after insert on public.content_files
  for each row execute function private.record_content_file();

-- Saves several items in one transaction. Runs with the caller's own rights, so
-- row level security applies. A base version that no longer matches cancels everything.
-- What was deleted does not exist for anybody, so something new can have its id.
-- The answer is one list and not a set of rows, of which Supabase returns 1000 at most.
create function public.save_content_items(items jsonb) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  item jsonb;
  saved public.content_items;
  answer jsonb[] := '{}';
begin
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) > 2000 then
    raise exception 'Expected a list of at most 2000 items' using errcode = '22023';
  end if;
  for item in select value from jsonb_array_elements(items) loop
    if item ->> 'baseVersion' is null then
      insert into public.content_items (kind, id, status, in_core, data)
      values (item ->> 'kind', item ->> 'id', item ->> 'status', (item ->> 'inCore')::boolean, item -> 'data')
      on conflict (kind, id) do update
      set status = excluded.status, in_core = excluded.in_core, data = excluded.data, deleted_at = null
      where content_items.deleted_at is not null
      returning * into saved;
    else
      update public.content_items c
      set status = item ->> 'status', in_core = (item ->> 'inCore')::boolean, data = item -> 'data', deleted_at = null
      where c.kind = item ->> 'kind' and c.id = item ->> 'id' and c.version = (item ->> 'baseVersion')::integer
      returning * into saved;
    end if;
    if not found then
      raise exception 'conflict: % %', item ->> 'kind', item ->> 'id' using errcode = '40001';
    end if;
    answer := answer || to_jsonb(saved);
  end loop;
  return to_jsonb(answer);
end;
$$;
revoke all on function public.save_content_items(jsonb) from public, anon;
grant execute on function public.save_content_items(jsonb) to authenticated;

------------------------------------------------------------------ access rules

alter table public.admins enable row level security;
alter table public.content_items enable row level security;
alter table public.content_item_versions enable row level security;
alter table public.content_files enable row level security;
alter table public.releases enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.admins, public.content_items, public.content_item_versions,
  public.content_files, public.releases, public.audit_log from anon, authenticated;

grant select on public.admins, public.content_items, public.content_item_versions,
  public.content_files, public.releases, public.audit_log to authenticated;
grant insert (kind, id, status, in_core, data), update (status, in_core, data, deleted_at) on public.content_items to authenticated;
grant insert (hash, mime, bytes, name, width, height, duration_ms) on public.content_files to authenticated;
-- For the publish function. Newer projects give no rights by themselves.
grant select on public.admins, public.content_items, public.content_files, public.releases to service_role;
grant insert on public.releases, public.audit_log to service_role;

create policy "administrators see each other" on public.admins
  for select to authenticated using ((select public.is_admin()));

create policy "administrators read items" on public.content_items
  for select to authenticated using ((select public.is_admin()));
create policy "administrators add items" on public.content_items
  for insert to authenticated with check ((select public.is_admin()));
create policy "administrators edit items" on public.content_items
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "administrators read history" on public.content_item_versions
  for select to authenticated using ((select public.is_admin()));

create policy "administrators read files" on public.content_files
  for select to authenticated using ((select public.is_admin()));
create policy "administrators add files" on public.content_files
  for insert to authenticated with check ((select public.is_admin()));

create policy "administrators read releases" on public.releases
  for select to authenticated using ((select public.is_admin()));

create policy "administrators read the audit log" on public.audit_log
  for select to authenticated using ((select public.is_admin()));

-- There are deliberately no policies for deleting anything, and none for writing
-- releases, history or the audit log: only triggers and the publish function do that.
