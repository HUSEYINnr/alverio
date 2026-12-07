-- 1) Supabase > SQL Editor bölümünde çalıştır.
-- 2) Aşağıdaki ADMIN_USER_ID değerini Authentication > Users bölümünde
--    kendi kullanıcını oluşturduktan sonra görünen UUID ile değiştir.

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  price numeric(12,2) not null default 0,
  badge text default 'İLAN',
  condition text,
  location text,
  description text,
  images text[] not null default '{}',
  is_sold boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.listings enable row level security;

-- Herkes ilanları okuyabilir.
drop policy if exists "Public can read listings" on public.listings;
create policy "Public can read listings" on public.listings
for select to anon, authenticated using (true);

-- AŞAĞIDAKİ UUID'Yİ KENDİ AUTH USER UUID'N İLE DEĞİŞTİR.
-- Örnek UUID yazma; gerçek kullanıcı UUID'sini Supabase panelinden kopyala.
drop policy if exists "Admin can insert listings" on public.listings;
create policy "Admin can insert listings" on public.listings
for insert to authenticated
with check (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

drop policy if exists "Admin can update listings" on public.listings;
create policy "Admin can update listings" on public.listings
for update to authenticated
using (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid)
with check (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

drop policy if exists "Admin can delete listings" on public.listings;
create policy "Admin can delete listings" on public.listings
for delete to authenticated
using (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

-- Storage > Buckets kısmında product-images adında PUBLIC bir bucket oluştur.
-- Sonra bu storage policy'lerini ADMIN_USER_ID alanını değiştirerek çalıştır.
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images" on storage.objects
for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images" on storage.objects
for insert to authenticated
with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text and auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

drop policy if exists "Admin can update product images" on storage.objects;
create policy "Admin can update product images" on storage.objects
for update to authenticated
using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text and auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid)
with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text and auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

drop policy if exists "Admin can delete product images" on storage.objects;
create policy "Admin can delete product images" on storage.objects
for delete to authenticated
using (bucket_id = 'product-images' and (storage.foldername(name))[1] = auth.uid()::text and auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);
