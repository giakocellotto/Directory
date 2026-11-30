-- =====================================================================
-- TYPE FOUNDRY DIRECTORY — database schema (Supabase / PostgreSQL)
-- Run once in the Supabase SQL editor, then run 0002_seed.sql.
-- =====================================================================

-- gen_random_uuid() is built into PostgreSQL 13+

-- ---------------------------------------------------------------------
-- Settings: the email that receives the admin role on sign-up.
-- (Not a secret. The admin PASSWORD is never stored here.)
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);
insert into public.app_settings (key, value) values
  ('admin_email', 'giakocellotto@gmail.com'),
  ('admin_username', 'giakocellotto')
on conflict (key) do nothing;
alter table public.app_settings enable row level security;
-- no policies: only security-definer functions read it

-- ---------------------------------------------------------------------
-- Profiles (1:1 with auth.users). Email stays private in auth.users.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text not null unique
              check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text,
  bio         text,
  website     text,
  role        text not null default 'user' check (role in ('user','admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Username availability (used live in the sign-up form)
create or replace function public.username_available(p_username text)
returns boolean language sql stable security definer set search_path = public as $$
  select lower(p_username) ~ '^[a-z0-9_]{3,30}$'
     and lower(p_username) <> (select value from public.app_settings where key = 'admin_username')
     and not exists (select 1 from public.profiles where username = lower(p_username));
$$;

-- Create the profile when a user signs up (username comes from signUp metadata)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_username text := lower(coalesce(new.raw_user_meta_data->>'username', ''));
  v_admin_email text := (select value from public.app_settings where key = 'admin_email');
  v_admin_username text := (select value from public.app_settings where key = 'admin_username');
  v_is_admin boolean := lower(new.email) = lower(v_admin_email);
begin
  if v_is_admin then
    v_username := v_admin_username;
  elsif v_username = v_admin_username then
    raise exception 'Username reserved';
  end if;
  if v_username !~ '^[a-z0-9_]{3,30}$' then
    v_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;
  if exists (select 1 from public.profiles where username = v_username) then
    if v_is_admin then raise exception 'Admin username already taken'; end if;
    v_username := left(v_username, 22) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;
  insert into public.profiles (id, username, role)
  values (new.id, v_username, case when v_is_admin then 'admin' else 'user' end);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users cannot promote themselves or take the reserved username
create or replace function public.protect_profile()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_admin_username text := (select value from public.app_settings where key = 'admin_username');
begin
  new.username := lower(new.username);
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Not allowed to change role';
  end if;
  if new.username <> old.username and new.username = v_admin_username then
    raise exception 'Username reserved';
  end if;
  if old.username = v_admin_username and new.username <> old.username then
    raise exception 'The admin username cannot be changed';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

-- ---------------------------------------------------------------------
-- Catalogue (managed by admin only)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  kind       text not null default 'category' check (kind in ('category','style')),
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.foundries (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name              text not null,
  short_description text,
  description       text,
  about             text,
  country           text,
  city              text,
  website_url       text not null,
  image_url         text,
  typefaces         text[] not null default '{}',
  tags              text[] not null default '{}',
  is_published      boolean not null default true,
  needs_review      boolean not null default false,
  save_count        int not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists foundries_created_idx on public.foundries (created_at desc);
create index if not exists foundries_name_idx on public.foundries (lower(name));

create table if not exists public.foundry_categories (
  foundry_id  uuid not null references public.foundries(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (foundry_id, category_id)
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists foundries_touch on public.foundries;
create trigger foundries_touch before update on public.foundries
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Saved foundries (private to each user)
-- ---------------------------------------------------------------------
create table if not exists public.saved_foundries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade default auth.uid(),
  foundry_id uuid not null references public.foundries(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, foundry_id)
);

-- popularity counter (saves) kept on the foundry row
create or replace function public.sync_save_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.foundries set save_count = save_count + 1 where id = new.foundry_id;
  elsif tg_op = 'DELETE' then
    update public.foundries set save_count = greatest(save_count - 1, 0) where id = old.foundry_id;
  end if;
  return null;
end $$;
drop trigger if exists saved_count on public.saved_foundries;
create trigger saved_count after insert or delete on public.saved_foundries
  for each row execute function public.sync_save_count();

-- ---------------------------------------------------------------------
-- Blocks (personal collections) and their items
-- ---------------------------------------------------------------------
create table if not exists public.blocks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title       text not null check (length(title) between 1 and 140),
  description text,
  visibility  text not null default 'private' check (visibility in ('private','public')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists blocks_user_idx on public.blocks (user_id, updated_at desc);
drop trigger if exists blocks_touch on public.blocks;
create trigger blocks_touch before update on public.blocks
  for each row execute function public.touch_updated_at();

create table if not exists public.block_items (
  id              uuid primary key default gen_random_uuid(),
  block_id        uuid not null references public.blocks(id) on delete cascade,
  type            text not null check (type in ('foundry','link','text','note','image','block')),
  foundry_id      uuid references public.foundries(id) on delete cascade,
  linked_block_id uuid references public.blocks(id) on delete cascade,
  title           text,
  content         text,
  url             text,
  image_path      text,
  position        int not null default 0,
  created_at      timestamptz not null default now(),
  check (type <> 'foundry' or foundry_id is not null),
  check (type <> 'block'   or (linked_block_id is not null and linked_block_id <> block_id)),
  check (type <> 'link'    or url is not null),
  check (type <> 'image'   or image_path is not null)
);
create index if not exists block_items_block_idx on public.block_items (block_id, position);

-- bump the parent block's updated_at whenever items change
create or replace function public.bump_block()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.blocks set updated_at = now()
   where id = coalesce(new.block_id, old.block_id);
  return null;
end $$;
drop trigger if exists block_items_bump on public.block_items;
create trigger block_items_bump after insert or update or delete on public.block_items
  for each row execute function public.bump_block();

create or replace function public.can_read_block(p_block uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks b
                  where b.id = p_block and (b.visibility = 'public' or b.user_id = auth.uid()));
$$;
create or replace function public.owns_block(p_block uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks b where b.id = p_block and b.user_id = auth.uid());
$$;

-- append helper: next position
create or replace function public.set_item_position()
returns trigger language plpgsql as $$
begin
  if new.position is null or new.position = 0 then
    select coalesce(max(position), 0) + 1 into new.position
      from public.block_items where block_id = new.block_id;
  end if;
  return new;
end $$;
drop trigger if exists block_items_position on public.block_items;
create trigger block_items_position before insert on public.block_items
  for each row execute function public.set_item_position();

-- reorder all items of a block in one call
create or replace function public.reorder_block_items(p_block uuid, p_ids uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.owns_block(p_block) then raise exception 'Not allowed'; end if;
  update public.block_items bi
     set position = x.ord
    from unnest(p_ids) with ordinality as x(id, ord)
   where bi.id = x.id and bi.block_id = p_block;
end $$;

-- ---------------------------------------------------------------------
-- Hot Foundries: scheduled selections
-- The live selection is the most recent one whose publish_at <= now().
-- If no new selection is scheduled, the previous one stays visible.
-- ---------------------------------------------------------------------
create table if not exists public.hot_selections (
  id          uuid primary key default gen_random_uuid(),
  title       text,
  note        text,
  publish_at  timestamptz not null,
  expires_at  timestamptz,
  created_by  uuid references auth.users(id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists hot_selections_publish_idx on public.hot_selections (publish_at desc);
drop trigger if exists hot_selections_touch on public.hot_selections;
create trigger hot_selections_touch before update on public.hot_selections
  for each row execute function public.touch_updated_at();

create table if not exists public.hot_foundries (
  id           uuid primary key default gen_random_uuid(),
  selection_id uuid not null references public.hot_selections(id) on delete cascade,
  foundry_id   uuid not null references public.foundries(id) on delete cascade,
  position     int not null default 0,
  unique (selection_id, foundry_id)
);

create or replace function public.bump_selection()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.hot_selections set updated_at = now()
   where id = coalesce(new.selection_id, old.selection_id);
  return null;
end $$;
drop trigger if exists hot_foundries_bump on public.hot_foundries;
create trigger hot_foundries_bump after insert or update or delete on public.hot_foundries
  for each row execute function public.bump_selection();

create or replace function public.current_hot_selection()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.hot_selections
   where publish_at <= now()
   order by publish_at desc limit 1;
$$;

-- When does the next scheduled selection go live? (lets clients refresh on time)
create or replace function public.next_hot_publish_at()
returns timestamptz language sql stable security definer set search_path = public as $$
  select min(publish_at) from public.hot_selections where publish_at > now();
$$;

-- ---------------------------------------------------------------------
-- Search (name, city, country, description, tags, typefaces, categories)
-- ---------------------------------------------------------------------
create or replace function public.search_foundries(
  p_query    text default null,
  p_country  text default null,
  p_style    text default null,   -- category slug with kind = 'style'
  p_category text default null,   -- category slug with kind = 'category'
  p_since    timestamptz default null,
  p_sort     text default 'name', -- name | newest | popular
  p_limit    int default 500
) returns setof public.foundries
language sql stable set search_path = public as $$
  select f.* from public.foundries f
  where (f.is_published or public.is_admin())
    and (p_country is null or f.country = p_country)
    and (p_since is null or f.created_at >= p_since)
    and (p_style is null or exists (
          select 1 from public.foundry_categories fc join public.categories c on c.id = fc.category_id
           where fc.foundry_id = f.id and c.slug = p_style))
    and (p_category is null or exists (
          select 1 from public.foundry_categories fc join public.categories c on c.id = fc.category_id
           where fc.foundry_id = f.id and c.slug = p_category))
    and (coalesce(trim(p_query), '') = '' or (
          concat_ws(' ', f.name, f.short_description, f.description, f.about, f.city, f.country,
                    f.website_url, array_to_string(f.tags, ' '), array_to_string(f.typefaces, ' '),
                    (select string_agg(c.name, ' ') from public.foundry_categories fc
                       join public.categories c on c.id = fc.category_id where fc.foundry_id = f.id))
          ilike '%' || trim(p_query) || '%'))
  order by
    case when p_sort = 'popular' then f.save_count end desc nulls last,
    case when p_sort = 'newest'  then f.created_at end desc nulls last,
    lower(f.name) asc
  limit p_limit;
$$;

-- ---------------------------------------------------------------------
-- Admin: list users (email is only ever exposed to the admin)
-- ---------------------------------------------------------------------
create or replace function public.admin_list_users()
returns table (id uuid, username text, email text, role text, created_at timestamptz,
               email_confirmed boolean, blocks int, saved int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  return query
    select p.id, p.username, u.email::text, p.role, p.created_at,
           (u.email_confirmed_at is not null),
           (select count(*)::int from public.blocks b where b.user_id = p.id),
           (select count(*)::int from public.saved_foundries s where s.user_id = p.id)
      from public.profiles p join auth.users u on u.id = p.id
     order by p.created_at desc;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.categories         enable row level security;
alter table public.foundries          enable row level security;
alter table public.foundry_categories enable row level security;
alter table public.saved_foundries    enable row level security;
alter table public.blocks             enable row level security;
alter table public.block_items        enable row level security;
alter table public.hot_selections     enable row level security;
alter table public.hot_foundries      enable row level security;

-- profiles: public usernames, edit own
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

-- catalogue: everyone reads, only admin writes
drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select using (true);
drop policy if exists categories_admin on public.categories;
create policy categories_admin on public.categories for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists foundries_read on public.foundries;
create policy foundries_read on public.foundries for select
  using (is_published or public.is_admin());
drop policy if exists foundries_admin on public.foundries;
create policy foundries_admin on public.foundries for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists fc_read on public.foundry_categories;
create policy fc_read on public.foundry_categories for select using (true);
drop policy if exists fc_admin on public.foundry_categories;
create policy fc_admin on public.foundry_categories for all
  using (public.is_admin()) with check (public.is_admin());

-- saved: strictly private
drop policy if exists saved_own on public.saved_foundries;
create policy saved_own on public.saved_foundries for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- blocks: owner full access; public blocks readable by all
drop policy if exists blocks_read on public.blocks;
create policy blocks_read on public.blocks for select
  using (visibility = 'public' or user_id = auth.uid());
drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks for insert with check (user_id = auth.uid());
drop policy if exists blocks_update on public.blocks;
create policy blocks_update on public.blocks for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks for delete using (user_id = auth.uid());

drop policy if exists items_read on public.block_items;
create policy items_read on public.block_items for select using (public.can_read_block(block_id));
drop policy if exists items_insert on public.block_items;
create policy items_insert on public.block_items for insert
  with check (public.owns_block(block_id)
              and (linked_block_id is null or public.owns_block(linked_block_id)));
drop policy if exists items_update on public.block_items;
create policy items_update on public.block_items for update
  using (public.owns_block(block_id)) with check (public.owns_block(block_id));
drop policy if exists items_delete on public.block_items;
create policy items_delete on public.block_items for delete using (public.owns_block(block_id));

-- hot: everyone sees published selections; admin sees and edits everything
drop policy if exists hot_sel_read on public.hot_selections;
create policy hot_sel_read on public.hot_selections for select
  using (publish_at <= now() or public.is_admin());
drop policy if exists hot_sel_admin on public.hot_selections;
create policy hot_sel_admin on public.hot_selections for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists hot_read on public.hot_foundries;
create policy hot_read on public.hot_foundries for select using (
  public.is_admin() or exists (select 1 from public.hot_selections s
                                where s.id = selection_id and s.publish_at <= now()));
drop policy if exists hot_admin on public.hot_foundries;
create policy hot_admin on public.hot_foundries for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Grants (Supabase roles)
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant usage on schema public to anon, authenticated;
    grant select on public.profiles, public.categories, public.foundries, public.foundry_categories,
                    public.blocks, public.block_items, public.hot_selections, public.hot_foundries
      to anon, authenticated;
    grant insert, update, delete on public.profiles, public.categories, public.foundries,
                    public.foundry_categories, public.saved_foundries, public.blocks,
                    public.block_items, public.hot_selections, public.hot_foundries to authenticated;
    grant select on public.saved_foundries to authenticated;
    revoke execute on function public.admin_list_users() from anon;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Realtime: catalogue + Hot changes are pushed to every open client
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.foundries;      exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.hot_selections; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.hot_foundries;  exception when duplicate_object then null; end;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Storage buckets: foundry images (admin) and block images (each user's folder)
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values
      ('foundry-images', 'foundry-images', true),
      ('block-images',   'block-images',   true)
    on conflict (id) do nothing;

    drop policy if exists "foundry images read"  on storage.objects;
    drop policy if exists "foundry images admin" on storage.objects;
    drop policy if exists "block images read"    on storage.objects;
    drop policy if exists "block images own"     on storage.objects;
    drop policy if exists "block images own del" on storage.objects;

    create policy "foundry images read" on storage.objects for select
      using (bucket_id = 'foundry-images');
    create policy "foundry images admin" on storage.objects for all
      using (bucket_id = 'foundry-images' and public.is_admin())
      with check (bucket_id = 'foundry-images' and public.is_admin());
    create policy "block images read" on storage.objects for select
      using (bucket_id = 'block-images');
    create policy "block images own" on storage.objects for insert
      with check (bucket_id = 'block-images' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy "block images own del" on storage.objects for delete
      using (bucket_id = 'block-images' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;
end $$;
