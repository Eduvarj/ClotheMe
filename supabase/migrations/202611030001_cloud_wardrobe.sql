-- ClotheMe 2.0 - phase 1: private, per-account wardrobe.

create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_reference text not null,
  category text not null check (category in ('Playera', 'Pantalón', 'Calzado', 'Accesorio')),
  primary_color text check (
    primary_color is null
    or primary_color in (
      'Negro', 'Blanco', 'Gris', 'Beige', 'Café', 'Rojo',
      'Rosa', 'Naranja', 'Amarillo', 'Verde', 'Azul', 'Morado'
    )
  ),
  photo_path text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint clothing_items_owner_client_reference_key unique (owner_id, client_reference),
  constraint clothing_items_owner_photo_path_key unique (owner_id, photo_path),
  constraint clothing_items_photo_path_belongs_to_owner check (
    photo_path like owner_id::text || '/%'
  )
);

create index if not exists clothing_items_owner_created_at_idx
  on public.clothing_items (owner_id, created_at desc);

create or replace function public.set_clothing_items_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_clothing_items_updated_at on public.clothing_items;
create trigger set_clothing_items_updated_at
before update on public.clothing_items
for each row execute function public.set_clothing_items_updated_at();

alter table public.clothing_items enable row level security;

revoke all on public.clothing_items from anon;
grant select, insert, update, delete on public.clothing_items to authenticated;

drop policy if exists "clothing_items_select_own" on public.clothing_items;
create policy "clothing_items_select_own"
on public.clothing_items
for select
to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists "clothing_items_insert_own" on public.clothing_items;
create policy "clothing_items_insert_own"
on public.clothing_items
for insert
to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "clothing_items_update_own" on public.clothing_items;
create policy "clothing_items_update_own"
on public.clothing_items
for update
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

drop policy if exists "clothing_items_delete_own" on public.clothing_items;
create policy "clothing_items_delete_own"
on public.clothing_items
for delete
to authenticated
using ((select auth.uid()) = owner_id);

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'wardrobe-photos',
  'wardrobe-photos',
  false,
  8388608,
  array['image/jpeg']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "wardrobe_photos_select_own" on storage.objects;
create policy "wardrobe_photos_select_own"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'wardrobe-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

drop policy if exists "wardrobe_photos_insert_own" on storage.objects;
create policy "wardrobe_photos_insert_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'wardrobe-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

drop policy if exists "wardrobe_photos_update_own" on storage.objects;
create policy "wardrobe_photos_update_own"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'wardrobe-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
)
with check (
  bucket_id = 'wardrobe-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);

drop policy if exists "wardrobe_photos_delete_own" on storage.objects;
create policy "wardrobe_photos_delete_own"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'wardrobe-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
  and owner_id = (select auth.uid()::text)
);
