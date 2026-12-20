# Eli x AI — Glow Royale Changelog

This document records project changes made with AI assistance.

## 2026-12-20 — Player moderation and royal lobby refresh

- Added a protected Supabase moderation table for registered player accounts.
- Added an admin registered-player list sourced from `glow_profiles`, with player name, UID, registration date and current account status.
- Added admin actions to ban accounts, lift bans, suspend accounts and restore suspended accounts.
- Added server-side admin-session checks for moderation actions.
- Added a signed-in player account-status check that verifies the Supabase session and matching player UID before returning restriction status.
- Added a prominent full-screen account restriction notice for banned or suspended players. Banned players see: “There are abnormal activities in your account and it is banned.”
- Added periodic account-status rechecks so lifted restrictions can clear without re-registering.
- Refreshed the lobby palette to royal violet, midnight navy and gold while leaving the in-match HUD palette unchanged.
- Added responsive admin player rows and mobile-friendly controls.

## Deployment and verification

- Database migration: `add_glow_account_moderation` (applied).
- Frontend build and production deployment status to be recorded after CI/Vercel verification.
