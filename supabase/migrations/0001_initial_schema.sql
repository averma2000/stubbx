-- StubbX initial marketplace schema.
-- Apply this migration to a new Supabase project.
create extension if not exists pgcrypto;

create type public.user_role as enum (
  'farmer',
  'machine_owner',
  'biogas_buyer'
);

create type public.listing_status as enum (
  'draft',
  'active',
  'reserved',
  'sold',
  'inactive'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text unique,
  role public.user_role not null,
  district text,
  state text,
  created_at timestamptz not null default now()
);

create table public.farmer_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  farm_name text,
  land_area_acres numeric(10,2)
    check (land_area_acres is null or land_area_acres >= 0)
);

create table public.machine_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  business_name text,
  operator_provided boolean not null default false
);

create table public.buyer_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  organization_name text,
  procurement_capacity_tonnes numeric(12,2)
    check (procurement_capacity_tonnes is null or procurement_capacity_tonnes >= 0)
);

create table public.straw_listings (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id),
  title text not null,
  crop_type text not null,
  quantity_tonnes numeric(12,2) not null check (quantity_tonnes > 0),
  price_per_tonne numeric(12,2) not null check (price_per_tonne >= 0),
  description text,
  pickup_address text,
  district text not null,
  state text not null,
  latitude double precision,
  longitude double precision,
  status public.listing_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.machine_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  name text not null,
  machine_type text not null,
  description text,
  hourly_rate numeric(12,2) check (hourly_rate is null or hourly_rate >= 0),
  daily_rate numeric(12,2) check (daily_rate is null or daily_rate >= 0),
  district text not null,
  state text not null,
  available boolean not null default true,
  status public.listing_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.straw_orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.straw_listings(id),
  buyer_id uuid not null references public.profiles(id),
  quantity_tonnes numeric(12,2) not null check (quantity_tonnes > 0),
  agreed_price_per_tonne numeric(12,2) not null
    check (agreed_price_per_tonne >= 0),
  status text not null default 'requested'
    check (status in (
      'requested', 'accepted', 'rejected',
      'ready_for_pickup', 'completed', 'cancelled'
    )),
  created_at timestamptz not null default now()
);

create table public.machine_bookings (
  id uuid primary key default gen_random_uuid(),
  machine_listing_id uuid not null references public.machine_listings(id),
  renter_id uuid not null references public.profiles(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  quoted_total numeric(12,2)
    check (quoted_total is null or quoted_total >= 0),
  status text not null default 'requested'
    check (status in (
      'requested', 'accepted', 'rejected',
      'in_progress', 'completed', 'cancelled'
    )),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index straw_listings_geo_status_idx
  on public.straw_listings(state, district, status);
create index machine_listings_geo_status_idx
  on public.machine_listings(state, district, status);
create index notifications_user_idx
  on public.notifications(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.farmer_details enable row level security;
alter table public.machine_details enable row level security;
alter table public.buyer_details enable row level security;
alter table public.straw_listings enable row level security;
alter table public.machine_listings enable row level security;
alter table public.straw_orders enable row level security;
alter table public.machine_bookings enable row level security;
alter table public.notifications enable row level security;

-- Profiles and business details are private to their owner for this MVP.
create policy "profile owner read"
  on public.profiles for select to authenticated
  using (id = auth.uid());
create policy "profile owner insert"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "profile owner update"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Prevent a signed-in user from changing their account role after registration.
create or replace function public.prevent_profile_role_change()
returns trigger language plpgsql set search_path = public as $stubbx$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Account role cannot be changed by the account owner';
  end if;
  return new;
end;
$stubbx$;
create trigger profiles_role_immutable before update on public.profiles
for each row execute function public.prevent_profile_role_change();

create policy "farmer details owner access"
  on public.farmer_details for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "machine details owner access"
  on public.machine_details for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "buyer details owner access"
  on public.buyer_details for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "straw listings visible when active or owned"
  on public.straw_listings for select to authenticated
  using (status = 'active' or farmer_id = auth.uid());
create policy "farmers create own straw listings"
  on public.straw_listings for insert to authenticated
  with check (
    farmer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'farmer'
    )
  );
create policy "farmers update own straw listings"
  on public.straw_listings for update to authenticated
  using (farmer_id = auth.uid())
  with check (farmer_id = auth.uid());
create policy "farmers delete own straw listings"
  on public.straw_listings for delete to authenticated
  using (farmer_id = auth.uid());

create policy "machine listings visible when active or owned"
  on public.machine_listings for select to authenticated
  using (
    (status = 'active' and available)
    or owner_id = auth.uid()
  );
create policy "machine owners create own listings"
  on public.machine_listings for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'machine_owner'
    )
  );
create policy "machine owners update own listings"
  on public.machine_listings for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());
create policy "machine owners delete own listings"
  on public.machine_listings for delete to authenticated
  using (owner_id = auth.uid());

create policy "straw order parties read"
  on public.straw_orders for select to authenticated
  using (
    buyer_id = auth.uid()
    or exists (
      select 1 from public.straw_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  );
create policy "biogas buyers create orders"
  on public.straw_orders for insert to authenticated
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'biogas_buyer'
    )
  );
create policy "farmers update orders for their listings"
  on public.straw_orders for update to authenticated
  using (
    exists (
      select 1 from public.straw_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.straw_listings l
      where l.id = listing_id and l.farmer_id = auth.uid()
    )
  );

create policy "machine booking parties read"
  on public.machine_bookings for select to authenticated
  using (
    renter_id = auth.uid()
    or exists (
      select 1 from public.machine_listings m
      where m.id = machine_listing_id and m.owner_id = auth.uid()
    )
  );
create policy "eligible users create bookings"
  on public.machine_bookings for insert to authenticated
  with check (
    renter_id = auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role in ('farmer', 'biogas_buyer')
    )
  );
create policy "machine owners update bookings"
  on public.machine_bookings for update to authenticated
  using (
    exists (
      select 1 from public.machine_listings m
      where m.id = machine_listing_id and m.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.machine_listings m
      where m.id = machine_listing_id and m.owner_id = auth.uid()
    )
  );

create policy "users read own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy "users update own notifications"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
