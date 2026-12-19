# Glow Royale backend setup (prepared, not yet connected)

## Current status
The Supabase project `supabase-red-ferry` is paused. Supabase rejected restoring it because the organization has reached its free-plan limit of two active projects. No existing project was changed, and no migration has been applied.

## Before applying the migration
1. Upgrade the organization or pause one of its *active* projects to free a slot.
2. Restore `supabase-red-ferry` (project ref: `ecfpxnjayaffsfgfagvv`) or create a dedicated Glow Royale project.
3. Apply `supabase/migrations/202612190001_glow_royale_core.sql` using Supabase migrations.

## What the schema prepares
- Auth-linked player profiles with server-generated Runner names.
- Wallet balances for coins, diamonds and tokens.
- Transaction ledger structure.
- Mission catalogue and unique daily claim records.
- Private room and room-member tables for future Squad/4v4 services.
- Row Level Security on every exposed table.

## Important unfinished integration
The browser prototype still uses localStorage for its existing demo UI. This migration alone does not connect the game to Supabase. Next steps are Supabase Auth sign-in, profile/wallet loading, and Vercel server endpoints for admin grants, validated mission rewards, and room operations. Browser users must never be allowed to write wallet balances directly.

## Admin security
Use `ADMIN_USERNAME=elizzy` and a newly generated, long, unique `ADMIN_PASSWORD` only as Vercel server-side environment variables. Do not use `domain` as a production password and never put secrets in frontend files. Admin grants require server authentication, rate limiting, audit logging, and idempotency.

## Deploying from GitHub
Extract this ZIP and upload its contents into the root of a new private GitHub repository named `glow-royale`. In Vercel, import that repository and use Vite, build command `npm run build`, output directory `dist`.
