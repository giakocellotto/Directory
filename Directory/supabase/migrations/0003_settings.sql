-- =====================================================================
-- Settings: profile photo + per-user preferences (theme, UI font, grid)
-- Run after 0001 and 0002.
-- =====================================================================

alter table public.profiles add column if not exists avatar_url  text;
alter table public.profiles add column if not exists preferences jsonb not null default '{}'::jsonb;

-- Storage: avatars and user-imported UI fonts, each user writes only in their own folder
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public) values
      ('avatars', 'avatars', true),
      ('user-fonts', 'user-fonts', true)
    on conflict (id) do nothing;

    drop policy if exists "avatars read"        on storage.objects;
    drop policy if exists "avatars own insert"  on storage.objects;
    drop policy if exists "avatars own update"  on storage.objects;
    drop policy if exists "avatars own delete"  on storage.objects;
    drop policy if exists "fonts read"          on storage.objects;
    drop policy if exists "fonts own insert"    on storage.objects;
    drop policy if exists "fonts own update"    on storage.objects;
    drop policy if exists "fonts own delete"    on storage.objects;

    create policy "avatars read" on storage.objects for select using (bucket_id = 'avatars');
    create policy "avatars own insert" on storage.objects for insert
      with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy "avatars own update" on storage.objects for update
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy "avatars own delete" on storage.objects for delete
      using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

    create policy "fonts read" on storage.objects for select using (bucket_id = 'user-fonts');
    create policy "fonts own insert" on storage.objects for insert
      with check (bucket_id = 'user-fonts' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy "fonts own update" on storage.objects for update
      using (bucket_id = 'user-fonts' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy "fonts own delete" on storage.objects for delete
      using (bucket_id = 'user-fonts' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;
end $$;
