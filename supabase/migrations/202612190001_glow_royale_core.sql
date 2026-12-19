-- Glow Royale core schema. Apply only to a dedicated Glow Royale Supabase project.
-- All exposed tables use RLS. Browser clients cannot edit balances or issue rewards.

create table if not exists public.glow_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  player_name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.glow_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coins bigint not null default 0 check (coins >= 0),
  diamonds bigint not null default 0 check (diamonds >= 0),
  tokens bigint not null default 0 check (tokens >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.glow_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  currency text not null check (currency in ('coins','diamonds','tokens')),
  amount bigint not null check (amount <> 0),
  reason text not null,
  source text not null check (source in ('admin_grant','mission_reward','purchase','adjustment')),
  actor_user_id uuid references auth.users(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);
create index if not exists glow_transactions_user_created_idx
  on public.glow_transactions(user_id, created_at desc);

create table if not exists public.glow_missions (
  id text primary key,
  title text not null,
  description text not null,
  reward_currency text not null check (reward_currency in ('coins','diamonds','tokens')),
  reward_amount bigint not null check (reward_amount > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.glow_mission_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mission_id text not null references public.glow_missions(id),
  claim_period date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, mission_id, claim_period)
);

create table if not exists public.glow_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code char(8) not null unique,
  host_user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null check (mode in ('private_4v4','squad')),
  status text not null default 'waiting' check (status in ('waiting','in_progress','finished','cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours')
);

create table if not exists public.glow_room_members (
  room_id uuid not null references public.glow_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  team smallint check (team in (1,2)),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- New Auth users get a stable generated Runner name and an empty wallet.
create or replace function public.glow_handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare generated_name text;
begin
  generated_name := 'Runner-' || upper(substr(replace(new.id::text, '-', ''), 1, 8));
  insert into public.glow_profiles (id, player_name)
    values (new.id, generated_name) on conflict (id) do nothing;
  insert into public.glow_wallets (user_id)
    values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_glow_auth_user_created on auth.users;
create trigger on_glow_auth_user_created after insert on auth.users
  for each row execute function public.glow_handle_new_user();

insert into public.glow_missions (id, title, description, reward_currency, reward_amount)
values
  ('welcome_runner', 'Welcome, Runner', 'Complete your first sign-in.', 'coins', 40),
  ('first_drop', 'First Drop', 'Complete your first verified match.', 'coins', 75),
  ('bot_hunter', 'Bot Hunter', 'Complete a verified bot challenge.', 'diamonds', 5)
on conflict (id) do nothing;

alter table public.glow_profiles enable row level security;
alter table public.glow_wallets enable row level security;
alter table public.glow_transactions enable row level security;
alter table public.glow_missions enable row level security;
alter table public.glow_mission_claims enable row level security;
alter table public.glow_rooms enable row level security;
alter table public.glow_room_members enable row level security;

drop policy if exists glow_profiles_select_own on public.glow_profiles;
create policy glow_profiles_select_own on public.glow_profiles for select to authenticated
  using ((select auth.uid()) = id);
drop policy if exists glow_profiles_update_own on public.glow_profiles;
create policy glow_profiles_update_own on public.glow_profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists glow_wallets_select_own on public.glow_wallets;
create policy glow_wallets_select_own on public.glow_wallets for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists glow_transactions_select_own on public.glow_transactions;
create policy glow_transactions_select_own on public.glow_transactions for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists glow_missions_read_active on public.glow_missions;
create policy glow_missions_read_active on public.glow_missions for select to authenticated
  using (active = true);
drop policy if exists glow_mission_claims_select_own on public.glow_mission_claims;
create policy glow_mission_claims_select_own on public.glow_mission_claims for select to authenticated
  using ((select auth.uid()) = user_id);
-- Room tables intentionally have no client grants or policies yet; trusted
-- server endpoints will manage room membership and expose scoped room views.

-- No client write policies for wallets, ledger, claims or room membership.
-- Trusted server endpoints must perform grants, verified rewards and room operations.
grant select on public.glow_profiles, public.glow_wallets, public.glow_transactions,
  public.glow_missions, public.glow_mission_claims to authenticated;
grant update (player_name) on public.glow_profiles to authenticated;
