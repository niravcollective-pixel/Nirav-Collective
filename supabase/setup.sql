-- NIRAV storefront content management
-- Run once in the Supabase SQL Editor for project xhvysxresmuieycmzdcc.
create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image_url text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null default '',
  price numeric(10,2) not null check (price >= 0),
  compare_at_price numeric(10,2) check (compare_at_price is null or compare_at_price >= price),
  image_url text not null default '',
  images text[] not null default '{}',
  description text not null default '',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text not null default '',
  subtitle text not null default '',
  image_url text not null default '',
  button_text text not null default '',
  button_url text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists images text[] not null default '{}';

-- Razorpay checkout references. Payment status is updated only by the server after signature and capture verification.
alter table public.orders add column if not exists razorpay_order_id text not null default '';
alter table public.orders add column if not exists razorpay_payment_id text not null default '';
alter table public.orders add column if not exists payment_method text not null default 'razorpay';

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.homepage_sections enable row level security;

drop policy if exists "Public can view active categories" on public.categories;
create policy "Public can view active categories" on public.categories for select to anon, authenticated using (is_active = true);
drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories for all to authenticated using ((auth.jwt()->'app_metadata'->>'role') = 'admin') with check ((auth.jwt()->'app_metadata'->>'role') = 'admin');

drop policy if exists "Public can view active products" on public.products;
create policy "Public can view active products" on public.products for select to anon, authenticated using (is_active = true);
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated using ((auth.jwt()->'app_metadata'->>'role') = 'admin') with check ((auth.jwt()->'app_metadata'->>'role') = 'admin');

drop policy if exists "Public can view active homepage sections" on public.homepage_sections;
create policy "Public can view active homepage sections" on public.homepage_sections for select to anon, authenticated using (is_active = true);
drop policy if exists "Admins manage homepage sections" on public.homepage_sections;
create policy "Admins manage homepage sections" on public.homepage_sections for all to authenticated using ((auth.jwt()->'app_metadata'->>'role') = 'admin') with check ((auth.jwt()->'app_metadata'->>'role') = 'admin');

grant select on public.categories, public.products, public.homepage_sections to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.homepage_sections to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('nirav-media','nirav-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true, file_size_limit=5242880, allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Public reads NIRAV media" on storage.objects;
create policy "Public reads NIRAV media" on storage.objects for select to anon, authenticated using (bucket_id='nirav-media');
drop policy if exists "NIRAV admins upload media" on storage.objects;
create policy "NIRAV admins upload media" on storage.objects for insert to authenticated with check (bucket_id='nirav-media' and (auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "NIRAV admins update media" on storage.objects;
create policy "NIRAV admins update media" on storage.objects for update to authenticated using (bucket_id='nirav-media' and (auth.jwt()->'app_metadata'->>'role')='admin') with check (bucket_id='nirav-media' and (auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "NIRAV admins delete media" on storage.objects;
create policy "NIRAV admins delete media" on storage.objects for delete to authenticated using (bucket_id='nirav-media' and (auth.jwt()->'app_metadata'->>'role')='admin');

insert into public.categories(name,slug,image_url,sort_order) values
('Rings','rings','https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=700&q=85',1),
('Necklaces','necklaces','https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=85',2),
('Earrings','earrings','https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=85',3),
('Bracelets','bracelets','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85',4),
('Watches','watches','https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=85',5)
on conflict (slug) do nothing;

insert into public.products(name,slug,category,price,compare_at_price,image_url,description,is_featured,sort_order) values
('Lumina Solitaire Pendant','lumina-solitaire-pendant','Necklaces',890,1190,'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=700&q=85','A delicate everyday pendant.',true,1),
('Eternity Diamond Ring','eternity-diamond-ring','Rings',1250,1590,'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=700&q=85','A timeless ring for every occasion.',true,2),
('Classic Tennis Bracelet','classic-tennis-bracelet','Bracelets',1890,2290,'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=700&q=85','An elegant bracelet with a classic finish.',true,3),
('Halo Diamond Earrings','halo-diamond-earrings','Earrings',1150,1450,'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=700&q=85','Statement earrings for everyday elegance.',true,4)
on conflict (slug) do nothing;

insert into public.homepage_sections(section_key,title,subtitle,image_url,button_text,button_url,sort_order) values
('hero','Timeless Jewellery for Every You','Anti-Tarnish • Water Proof • Skin Friendly','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1600&q=90','Shop Collection','#products',1),
('everyday','Everyday Essentials','Simple. Elegant. Versatile.','https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85','Shop Now','#products',2),
('arrivals','New Arrivals','Fresh designs for a modern you.','https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85','Explore Now','#products',3)
on conflict (section_key) do nothing;

-- After creating the store owner's Supabase Auth user, grant admin access:
-- UPDATE auth.users SET raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb WHERE email = 'OWNER_EMAIL';
-- The user must sign out and sign back in to refresh their JWT.
