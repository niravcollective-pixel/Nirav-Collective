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
  material text not null default '',
  occasion text not null default '',
  materials text[] not null default '{}',
  occasions text[] not null default '{}',
  material_filter_enabled boolean not null default true,
  occasion_filter_enabled boolean not null default true,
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
alter table public.products add column if not exists material text not null default '';
alter table public.products add column if not exists occasion text not null default '';
alter table public.products add column if not exists materials text[] not null default '{}';
alter table public.products add column if not exists occasions text[] not null default '{}';
update public.products set materials=array[material]::text[] where cardinality(materials)=0 and nullif(btrim(material),'') is not null;
update public.products set occasions=array[occasion]::text[] where cardinality(occasions)=0 and nullif(btrim(occasion),'') is not null;
alter table public.products add column if not exists material_filter_enabled boolean not null default true;
alter table public.products add column if not exists occasion_filter_enabled boolean not null default true;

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



-- NIRAV inventory management
alter table public.products add column if not exists inventory_quantity integer not null default 0;
alter table public.products add column if not exists track_inventory boolean not null default false;

do $inventory_constraint$
begin
  if not exists (select 1 from pg_constraint where conname='products_inventory_quantity_nonnegative' and conrelid='public.products'::regclass) then
    alter table public.products add constraint products_inventory_quantity_nonnegative check (inventory_quantity >= 0);
  end if;
end
$inventory_constraint$;

create or replace function public.create_nirav_guest_order(
 p_customer_name text,p_customer_phone text,p_customer_email text,
 p_city text,p_address text,p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
 v_phone text := regexp_replace(coalesce(p_customer_phone,''),'[^0-9]','','g');
 v_customer_id uuid;
 v_order_id uuid;
 v_order_number text;
 v_item jsonb;
 v_product_id uuid;
 v_quantity integer;
 v_name text;
 v_image text;
 v_price numeric;
 v_track_inventory boolean;
 v_inventory_quantity integer;
 v_total numeric := 0;
 v_normalized_items jsonb := '[]'::jsonb;
begin
 if coalesce(trim(p_customer_name),'') = '' then raise exception 'Customer name is required'; end if;
 if length(v_phone) < 10 or length(v_phone) > 15 then raise exception 'Enter a valid customer phone number'; end if;
 if jsonb_typeof(coalesce(p_items,'[]'::jsonb)) <> 'array'
    or jsonb_array_length(coalesce(p_items,'[]'::jsonb)) = 0
    or jsonb_array_length(p_items) > 50 then
  raise exception 'Your shopping bag is empty or contains too many items';
 end if;

 insert into public.customer_contacts(full_name,phone,phone_normalized,email,city,address)
 values(trim(p_customer_name),trim(p_customer_phone),v_phone,coalesce(trim(p_customer_email),''),coalesce(trim(p_city),''),coalesce(trim(p_address),''))
 on conflict(phone_normalized) do update set
  full_name=excluded.full_name,
  phone=excluded.phone,
  email=case when excluded.email<>'' then excluded.email else customer_contacts.email end,
  city=case when excluded.city<>'' then excluded.city else customer_contacts.city end,
  address=case when excluded.address<>'' then excluded.address else customer_contacts.address end,
  updated_at=now()
 returning id into v_customer_id;

 for v_item in select value from jsonb_array_elements(p_items) as t(value) loop
  begin
   v_product_id := (v_item->'product'->>'id')::uuid;
  exception when others then
   raise exception 'A product in your cart is no longer valid. Please refresh your cart.';
  end;
  v_quantity := greatest(1,least(coalesce((v_item->>'quantity')::integer,1),99));
  select name,image_url,price,track_inventory,inventory_quantity
   into v_name,v_image,v_price,v_track_inventory,v_inventory_quantity
  from public.products where id=v_product_id and is_active=true;
  if not found then raise exception 'A product in your cart is unavailable. Please refresh your cart.'; end if;
  if v_track_inventory and v_inventory_quantity < v_quantity then
   raise exception 'Only % units of % are currently available. Please update your bag.',v_inventory_quantity,v_name;
  end if;
  v_total := v_total + (v_price*v_quantity);
  v_normalized_items := v_normalized_items || jsonb_build_array(jsonb_build_object(
   'product',jsonb_build_object('id',v_product_id,'name',v_name,'price',v_price,'image_url',v_image,'track_inventory',v_track_inventory,'inventory_quantity',v_inventory_quantity),
   'quantity',v_quantity
  ));
 end loop;

 v_order_number := 'NRV-'||to_char(now(),'YYYYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
 insert into public.orders(user_id,customer_id,customer_name,customer_phone,customer_email,order_number,status,payment_status,total_amount,currency,items,shipping_address)
 values(auth.uid(),v_customer_id,trim(p_customer_name),trim(p_customer_phone),coalesce(trim(p_customer_email),''),v_order_number,'pending','pending',v_total,'INR',v_normalized_items,
 jsonb_build_object('name',trim(p_customer_name),'phone',trim(p_customer_phone),'email',coalesce(trim(p_customer_email),''),'address',coalesce(trim(p_address),''),'city',coalesce(trim(p_city),''),'country','India'))
 returning id into v_order_id;
 return jsonb_build_object('order_id',v_order_id,'order_number',v_order_number,'total_amount',v_total);
end;
$function$;

create or replace function public.complete_nirav_paid_order(p_order_id uuid,p_payment_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
 v_order public.orders%rowtype;
 v_line record;
 v_track_inventory boolean;
 v_inventory_quantity integer;
 v_inventory_issue boolean := false;
 v_inventory_message text := '';
begin
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found'; end if;
 if v_order.payment_status='paid' then
  return jsonb_build_object('order_id',v_order.id,'order_number',v_order.order_number,'total_amount',v_order.total_amount,'inventory_issue',(v_order.admin_notes ilike '%INVENTORY REVIEW REQUIRED%'),'inventory_message',coalesce(v_order.admin_notes,''));
 end if;

 for v_line in
  select (entry.value->'product'->>'id')::uuid as product_id,
         sum(greatest(1,least(coalesce((entry.value->>'quantity')::integer,1),99)))::integer as quantity
  from jsonb_array_elements(v_order.items) as entry(value)
  group by 1 order by 1
 loop
  select track_inventory,inventory_quantity into v_track_inventory,v_inventory_quantity
  from public.products where id=v_line.product_id for update;
  if not found then
   v_inventory_issue:=true;
   v_inventory_message:=concat_ws('; ',nullif(v_inventory_message,''),'A product no longer exists ('||v_line.product_id::text||')');
  elsif v_track_inventory and v_inventory_quantity<v_line.quantity then
   v_inventory_issue:=true;
   v_inventory_message:=concat_ws('; ',nullif(v_inventory_message,''),'Insufficient stock for product '||v_line.product_id::text||': '||v_inventory_quantity||' available, '||v_line.quantity||' ordered');
  end if;
 end loop;

 if not v_inventory_issue then
  for v_line in
   select (entry.value->'product'->>'id')::uuid as product_id,
          sum(greatest(1,least(coalesce((entry.value->>'quantity')::integer,1),99)))::integer as quantity
   from jsonb_array_elements(v_order.items) as entry(value)
   group by 1 order by 1
  loop
   update public.products set inventory_quantity=inventory_quantity-v_line.quantity,updated_at=now()
   where id=v_line.product_id and track_inventory=true;
  end loop;
 end if;

 update public.orders
 set status='pending',payment_status='paid',payment_method='razorpay',razorpay_payment_id=p_payment_id,payment_reference=p_payment_id,
     admin_notes=case when v_inventory_issue then concat_ws(E'\n',nullif(v_order.admin_notes,''),'PAYMENT RECEIVED - INVENTORY REVIEW REQUIRED: '||v_inventory_message) else v_order.admin_notes end,
     updated_at=now()
 where id=v_order.id;
 return jsonb_build_object('order_id',v_order.id,'order_number',v_order.order_number,'total_amount',v_order.total_amount,'inventory_issue',v_inventory_issue,'inventory_message',v_inventory_message);
end;
$function$;

revoke all on function public.complete_nirav_paid_order(uuid,text) from public, anon, authenticated;
grant execute on function public.complete_nirav_paid_order(uuid,text) to service_role;


-- Secure phone-verified guest customer history lookup
create or replace function public.get_nirav_customer_history()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_temp'
as $function$
declare
 v_user_id uuid := auth.uid();
 v_verified_phone text;
 v_phone_digits text;
 v_phone_variants text[];
 v_profile jsonb;
 v_orders jsonb;
begin
 if v_user_id is null then
  raise exception 'Sign in with your verified mobile number to view order history.';
 end if;

 select phone into v_verified_phone
 from auth.users
 where id = v_user_id
   and phone_confirmed_at is not null;

 if coalesce(v_verified_phone,'') = '' then
  raise exception 'A verified mobile number is required to view customer orders.';
 end if;

 v_phone_digits := regexp_replace(v_verified_phone,'[^0-9]','','g');
 if length(v_phone_digits) < 10 or length(v_phone_digits) > 15 then
  raise exception 'The verified mobile number is invalid.';
 end if;

 v_phone_variants := array[v_phone_digits]::text[];
 if length(v_phone_digits)=10 then
  v_phone_variants := array_append(v_phone_variants,'91'||v_phone_digits);
 elsif length(v_phone_digits)=12 and left(v_phone_digits,2)='91' then
  v_phone_variants := array_append(v_phone_variants,right(v_phone_digits,10));
 end if;

 select jsonb_build_object(
  'full_name',c.full_name,
  'phone',c.phone,
  'email',c.email,
  'city',c.city,
  'address',c.address
 )
 into v_profile
 from public.customer_contacts c
 where c.phone_normalized = any(v_phone_variants)
 order by c.updated_at desc
 limit 1;

 select coalesce(
  jsonb_agg(
   jsonb_build_object(
    'id',o.id,
    'order_number',o.order_number,
    'status',o.status,
    'payment_status',o.payment_status,
    'payment_method',o.payment_method,
    'total_amount',o.total_amount,
    'currency',o.currency,
    'items',o.items,
    'shipping_address',o.shipping_address,
    'created_at',o.created_at,
    'expected_delivery_date',o.expected_delivery_date
   ) order by o.created_at desc
  ),
  '[]'::jsonb
 )
 into v_orders
 from public.orders o
 where o.customer_id in (
   select c.id
   from public.customer_contacts c
   where c.phone_normalized = any(v_phone_variants)
  )
  or regexp_replace(coalesce(o.customer_phone,''),'[^0-9]','','g') = any(v_phone_variants);

 return jsonb_build_object(
  'phone',v_verified_phone,
  'profile',v_profile,
  'orders',v_orders
 );
end;
$function$;

revoke all on function public.get_nirav_customer_history() from public, anon;
grant execute on function public.get_nirav_customer_history() to authenticated;


-- Rate limits for CAPTCHA-protected phone-only order lookup.
-- The table is accessed only by the server using the Supabase secret/service role key.
create table if not exists public.customer_order_lookup_attempts (
 id uuid primary key default gen_random_uuid(),
 phone_hash text not null,
 ip_hash text not null,
 created_at timestamptz not null default now()
);
create index if not exists customer_order_lookup_phone_time_idx
 on public.customer_order_lookup_attempts(phone_hash,created_at desc);
create index if not exists customer_order_lookup_ip_time_idx
 on public.customer_order_lookup_attempts(ip_hash,created_at desc);
alter table public.customer_order_lookup_attempts enable row level security;
revoke all on table public.customer_order_lookup_attempts from public, anon, authenticated;
grant all on table public.customer_order_lookup_attempts to service_role;


-- Password-based customer profiles and per-account wishlist

create table if not exists public.customer_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null,
 phone text not null unique,
 address text not null default '',
 pincode text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint customer_profiles_full_name_nonempty check (length(btrim(full_name)) > 0),
 constraint customer_profiles_phone_format check (phone ~ '^\+[1-9][0-9]{7,14}$'),
 constraint customer_profiles_pincode_format check (pincode ~ '^[1-9][0-9]{5}$')
);

create table if not exists public.customer_wishlist (
 user_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key (user_id,product_id)
);

alter table public.customer_profiles enable row level security;
alter table public.customer_wishlist enable row level security;

revoke all on public.customer_profiles from public,anon;
revoke all on public.customer_wishlist from public,anon;
grant select,insert,update,delete on public.customer_profiles to authenticated;
grant select,insert,update,delete on public.customer_wishlist to authenticated;

drop policy if exists "Customers manage their own profile" on public.customer_profiles;
create policy "Customers manage their own profile"
 on public.customer_profiles
 for all
 to authenticated
 using ((select auth.uid())=user_id)
 with check ((select auth.uid())=user_id);

drop policy if exists "Customers manage their own wishlist" on public.customer_wishlist;
create policy "Customers manage their own wishlist"
 on public.customer_wishlist
 for all
 to authenticated
 using ((select auth.uid())=user_id)
 with check ((select auth.uid())=user_id);

create index if not exists customer_wishlist_product_idx on public.customer_wishlist(product_id);
