alter table public.glow_combat_access add column if not exists nr_enabled boolean not null default false;
alter table public.glow_combat_access add column if not exists ak_enabled boolean not null default false;
