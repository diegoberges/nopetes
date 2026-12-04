-- Initial schema for run-planification (Strava-authenticated users + multi-plan storage)

-- 1. Users (identified by Strava athlete ID)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  strava_athlete_id bigint unique not null,
  first_name text not null default '',
  last_name text not null default '',
  avatar_url text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- 2. Plans (metadata + editable plan configuration, without heavy GPS track points)
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  notes text not null default '',

  -- Course summary
  track_source text not null check (track_source in ('gpx', 'strava')),
  strava_route_id text,
  total_distance_meters double precision not null,
  total_elevation_gain_meters double precision not null,

  -- Per-plan configuration
  global_pace_sec_per_km integer,
  terrain_adjust boolean not null default true,
  race_date date,
  race_time time,
  map_style text not null default 'road' check (map_style in ('road', 'trail')),
  map_layers jsonb not null default '{}'::jsonb,
  nutrition jsonb not null default '{}'::jsonb,
  zones jsonb not null default '[]'::jsonb,
  markers jsonb not null default '[]'::jsonb,

  -- Lifecycle & sharing
  archived_at timestamptz,
  is_public boolean not null default false,
  share_token uuid unique default gen_random_uuid(),
  last_opened_at timestamptz not null default now(),

  -- Optimistic concurrency & schema evolution
  version integer not null default 1,
  schema_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists plans_user_active_idx
  on public.plans (user_id, updated_at desc)
  where archived_at is null;

create index if not exists plans_user_all_idx
  on public.plans (user_id, updated_at desc);

-- 3. Track geometry stored 1:1 (compact [lat, lon, ele, distance] tuples)
create table if not exists public.plan_tracks (
  plan_id uuid primary key references public.plans(id) on delete cascade,
  points jsonb not null,
  points_count integer not null,
  updated_at timestamptz not null default now()
);

-- Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_updated_at on public.users;
create trigger users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

drop trigger if exists plans_updated_at on public.plans;
create trigger plans_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

drop trigger if exists plan_tracks_updated_at on public.plan_tracks;
create trigger plan_tracks_updated_at
  before update on public.plan_tracks
  for each row execute function public.set_updated_at();

-- Enable RLS with no public policies: only the Vercel backend using service_role accesses these tables
alter table public.users enable row level security;
alter table public.plans enable row level security;
alter table public.plan_tracks enable row level security;
