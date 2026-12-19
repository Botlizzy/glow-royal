create table if not exists public.glow_admin_credentials (
  id boolean primary key default true check (id),
  password_salt text not null,
  password_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.glow_admin_credentials enable row level security;
revoke all on table public.glow_admin_credentials from public, anon, authenticated;
grant select, insert, update on table public.glow_admin_credentials to service_role;
