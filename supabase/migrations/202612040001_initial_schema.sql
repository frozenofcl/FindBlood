-- FindBlood Tamil Nadu: Core PostgreSQL Schema
-- Follows Supabase & PostgreSQL best practices:
-- - bigint identity PKs (uuid FK to auth.users for user profiles)
-- - timestamptz everywhere
-- - explicit CHECK constraints & indexes on all foreign keys
-- - Row Level Security enabled on every public table

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to postgres;

-- 1. Location hierarchy
create table if not exists public.countries (
  id bigint generated always as identity primary key,
  name text not null unique,
  code text not null unique
);

create table if not exists public.states (
  id bigint generated always as identity primary key,
  country_id bigint not null references public.countries(id) on delete cascade,
  name text not null,
  code text not null,
  unique (country_id, name)
);
create index if not exists states_country_id_idx on public.states (country_id);

create table if not exists public.districts (
  id bigint generated always as identity primary key,
  state_id bigint not null references public.states(id) on delete cascade,
  name text not null,
  code text,
  unique (state_id, name)
);
create index if not exists districts_state_id_idx on public.districts (state_id);
create index if not exists districts_name_lower_idx on public.districts (lower(name));

create table if not exists public.cities (
  id bigint generated always as identity primary key,
  district_id bigint not null references public.districts(id) on delete cascade,
  name text not null,
  area_name text,
  pincode text,
  unique nulls not distinct (district_id, name, area_name)
);
create index if not exists cities_district_id_idx on public.cities (district_id);

-- 2. User profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text,
  first_name text not null default '',
  last_name text not null default '',
  role text not null default 'DONOR' check (role in ('DONOR', 'SEEKER', 'HOSPITAL', 'BLOOD_BANK', 'ADMIN')),
  phone_number text,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on public.profiles (role);

-- 3. Donor profiles & donation records
create table if not exists public.donor_profiles (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  display_name text not null default 'Donor',
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  district_id bigint references public.districts(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  area text,
  availability_status text not null default 'AVAILABLE' check (availability_status in ('AVAILABLE', 'TEMPORARILY_UNAVAILABLE', 'UNAVAILABLE')),
  contact_preference text not null default 'IN_APP' check (contact_preference in ('IN_APP', 'PHONE', 'EMAIL')),
  last_donation_date date,
  total_donations integer not null default 0 check (total_donations >= 0),
  verification_status text not null default 'PENDING' check (verification_status in ('VERIFIED', 'PENDING', 'UNVERIFIED')),
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists donor_profiles_district_id_idx on public.donor_profiles (district_id);
create index if not exists donor_profiles_city_id_idx on public.donor_profiles (city_id);
create index if not exists donor_profiles_match_idx on public.donor_profiles (availability_status, blood_group, district_id);

create table if not exists public.donation_records (
  id bigint generated always as identity primary key,
  donor_id bigint not null references public.donor_profiles(id) on delete cascade,
  hospital_name text not null,
  donation_date date not null,
  units_donated integer not null default 1 check (units_donated between 1 and 10),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists donation_records_donor_id_idx on public.donation_records (donor_id, donation_date desc);

-- 4. Hospital & Blood Bank profiles and live inventories
create table if not exists public.hospital_profiles (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  license_number text,
  address text not null,
  district_id bigint references public.districts(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  phone text not null,
  email text,
  emergency_helpline text,
  verification_status text not null default 'PENDING' check (verification_status in ('VERIFIED', 'PENDING', 'REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hospital_profiles_district_id_idx on public.hospital_profiles (district_id);
create index if not exists hospital_profiles_city_id_idx on public.hospital_profiles (city_id);
create index if not exists hospital_profiles_verification_idx on public.hospital_profiles (verification_status);

create table if not exists public.blood_bank_profiles (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  license_number text,
  address text not null,
  district_id bigint references public.districts(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  phone text not null,
  email text,
  emergency_helpline text,
  verification_status text not null default 'PENDING' check (verification_status in ('VERIFIED', 'PENDING', 'REJECTED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists blood_bank_profiles_district_id_idx on public.blood_bank_profiles (district_id);
create index if not exists blood_bank_profiles_city_id_idx on public.blood_bank_profiles (city_id);
create index if not exists blood_bank_profiles_verification_idx on public.blood_bank_profiles (verification_status);

create table if not exists public.blood_inventories (
  id bigint generated always as identity primary key,
  hospital_id bigint references public.hospital_profiles(id) on delete cascade,
  blood_bank_id bigint references public.blood_bank_profiles(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_available integer not null default 0 check (units_available >= 0),
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'CRITICAL', 'OUT_OF_STOCK')),
  last_updated timestamptz not null default now(),
  constraint blood_inventories_owner_xor check (
    (hospital_id is not null and blood_bank_id is null) or
    (hospital_id is null and blood_bank_id is not null)
  )
);
create unique index if not exists blood_inventories_hospital_bg_uidx on public.blood_inventories (hospital_id, blood_group) where hospital_id is not null;
create unique index if not exists blood_inventories_bb_bg_uidx on public.blood_inventories (blood_bank_id, blood_group) where blood_bank_id is not null;
create index if not exists blood_inventories_avail_idx on public.blood_inventories (blood_group, units_available) where units_available > 0;

-- 5. Blood requests & responses
create table if not exists public.blood_requests (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  patient_name text not null,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  units_required integer not null default 1 check (units_required between 1 and 20),
  hospital_name text not null,
  district_id bigint references public.districts(id) on delete set null,
  city_id bigint references public.cities(id) on delete set null,
  area text,
  required_date date not null,
  urgency text not null default 'NORMAL' check (urgency in ('NORMAL', 'URGENT', 'EMERGENCY')),
  status text not null default 'SEARCHING' check (status in ('SEARCHING', 'DONOR_CONTACTED', 'DONOR_CONFIRMED', 'FULFILLED', 'CANCELLED')),
  contact_phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists blood_requests_requester_id_idx on public.blood_requests (requester_id, created_at desc);
create index if not exists blood_requests_district_id_idx on public.blood_requests (district_id);
create index if not exists blood_requests_city_id_idx on public.blood_requests (city_id);
create index if not exists blood_requests_active_idx on public.blood_requests (status, urgency, blood_group, created_at desc);

create table if not exists public.request_responses (
  id bigint generated always as identity primary key,
  blood_request_id bigint not null references public.blood_requests(id) on delete cascade,
  donor_user_id uuid not null references public.profiles(id) on delete cascade,
  response_type text not null default 'CAN_HELP' check (response_type in ('CAN_HELP', 'NOT_AVAILABLE')),
  message text,
  created_at timestamptz not null default now(),
  unique (blood_request_id, donor_user_id)
);
create index if not exists request_responses_request_id_idx on public.request_responses (blood_request_id);
create index if not exists request_responses_donor_user_id_idx on public.request_responses (donor_user_id);

-- 6. Direct donor connection requests (privacy-safe handshake)
create table if not exists public.connection_requests (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  donor_id bigint not null references public.donor_profiles(id) on delete cascade,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  message text,
  status text not null default 'PENDING' check (status in ('PENDING', 'ACCEPTED', 'DECLINED')),
  created_at timestamptz not null default now()
);
create index if not exists connection_requests_requester_id_idx on public.connection_requests (requester_id);
create index if not exists connection_requests_donor_id_idx on public.connection_requests (donor_id);

-- 7. Notifications
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null default 'SYSTEM_NOTICE' check (notification_type in ('MATCH_FOUND', 'RESPONSE_RECEIVED', 'REQUEST_UPDATE', 'EMERGENCY_ALERT', 'SYSTEM_NOTICE')),
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_unread_idx on public.notifications (user_id, is_read, created_at desc);

-- Enable Row Level Security on every table in public
alter table public.countries enable row level security;
alter table public.states enable row level security;
alter table public.districts enable row level security;
alter table public.cities enable row level security;
alter table public.profiles enable row level security;
alter table public.donor_profiles enable row level security;
alter table public.donation_records enable row level security;
alter table public.hospital_profiles enable row level security;
alter table public.blood_bank_profiles enable row level security;
alter table public.blood_inventories enable row level security;
alter table public.blood_requests enable row level security;
alter table public.request_responses enable row level security;
alter table public.connection_requests enable row level security;
alter table public.notifications enable row level security;
