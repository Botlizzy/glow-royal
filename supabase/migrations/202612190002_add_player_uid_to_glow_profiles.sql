-- Add a server-generated unique public player identifier.
alter table public.glow_profiles
  add column if not exists player_uid text;

update public.glow_profiles
set player_uid = 'GR' || lpad(floor(random() * 10000000000)::bigint::text, 10, '0')
where player_uid is null;

alter table public.glow_profiles
  alter column player_uid set default ('GR' || lpad(floor(random() * 10000000000)::bigint::text, 10, '0')),
  alter column player_uid set not null;

create unique index if not exists glow_profiles_player_uid_key
  on public.glow_profiles(player_uid);
