-- Alverio: müşteri memnuniyeti yorumları
-- Supabase > SQL Editor bölümünde bu dosyanın tamamını çalıştır.
-- Yönetici UUID'si, mevcut Alverio kurulumundaki admin UUID'siyle eşleştirilmiştir.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

-- Eski/geniş izinleri kaldırıp bu tablo için güvenli politika setini baştan kur.
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'reviews'
  loop
    execute format('drop policy if exists %I on public.reviews', p.policyname);
  end loop;
end $$;

grant select, insert, update, delete on public.reviews to anon, authenticated;

-- Ziyaretçiler yalnızca bekleyen yorum gönderebilir.
create policy "Public can submit pending reviews"
on public.reviews for insert to anon, authenticated
with check (status = 'pending');

-- Herkes yalnızca onaylanmış yorumları görebilir.
create policy "Public can read approved reviews"
on public.reviews for select to anon, authenticated
using (status = 'approved');

-- Yönetici tüm yorumları görebilir ve durumlarını değiştirebilir.
create policy "Admin can read all reviews"
on public.reviews for select to authenticated
using (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

create policy "Admin can update reviews"
on public.reviews for update to authenticated
using (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid)
with check (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);

create policy "Admin can delete reviews"
on public.reviews for delete to authenticated
using (auth.uid() = 'aea3cdcf-6e12-4b8b-9e96-0064dd8b0e9d'::uuid);
