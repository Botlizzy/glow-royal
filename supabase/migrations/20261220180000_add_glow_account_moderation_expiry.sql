alter table public.glow_account_moderation
  add column if not exists expires_at timestamptz null;

comment on column public.glow_account_moderation.expires_at is
  'NULL means permanent account restriction; otherwise the restriction expires at this timestamp.';
