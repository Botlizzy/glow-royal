# Glow Royale — Web Prototype 0.3

A browser-based third-person shooter with a Free Fire-inspired lobby, tactical operator showcase, local cosmetics and missions, account/friends features backed by Supabase, and temporary online squad rooms.

## Vercel deployment

Keep the existing Vercel project connected to this GitHub repository. Pushes to its production branch trigger deployment. If Vercel asks for build settings, use `npm run build` and output directory `dist`.

The browser app expects `VITE_SUPABASE_URL` and either `VITE_SUPABASE_PUBLISHABLE_KEY` or `VITE_SUPABASE_ANON_KEY` in the Vercel environment. Vercel serves the game bundle; it does not deploy Supabase migrations or Edge Functions. Existing registration, player-account and wallet reads, moderation/admin actions, friends, and private-duel features also depend on the matching Supabase Auth/database schema, RPCs, and `admin-grant` Edge Function being available in the configured Supabase project. Keep service-role keys and admin secrets in Supabase/server-side secrets, never in `VITE_` variables or browser code. A Vercel Git push alone does not provision or update that backend.

## Controls

Desktop: WASD/arrows move, mouse aims, hold left-click to fire, R reloads, Q dash, Esc pauses.

Touch: landscape recommended; left joystick moves, FIRE shoots, RELOAD reloads, and DASH activates the ability. The in-battle settings panel lets players reposition and resize HUD controls.

## Online squad rooms

Open **Online Squad Room** from the lobby on the same deployed Glow Royale URL. One player creates a temporary six-character room code, shares it, and starts the match after others join. Rooms support up to eight players and use Supabase Realtime Broadcast and Presence. Every device needs internet access; sharing Wi-Fi alone does not create offline LAN play. Keep at least one room player connected throughout the match.

This room relay is a prototype, not a production multiplayer backend. Room topics use the app's public Supabase key, and anyone who learns a code may attempt to join. The current room host's browser relays basic hits; movement and health are not protected from a determined cheater. Rooms have no persistent state or reconnect recovery, and this room flow does not provide public matchmaking. Leave existing friend-duel and online-queue features on their separate Supabase channels. Do not use these prototype rooms for competitive play or sensitive data.

## Local development

For developers with Node.js 20+, install dependencies with `npm install`, then run `npm run start`. Run `npm test` for the project tests and `npm run build` to produce the Vite bundle. These commands are not needed for the user's Vercel workflow or for players joining rooms.

## Prototype limits and data

Account identity, player UID, rankings, and wallet balances are read from the configured Supabase backend when the corresponding account services are active. Cosmetic ownership/equipment, weapon loadouts, local mission claims, control settings, and portions of the demo progression are stored in browser local storage; those local values are device-specific and may be edited by the player. The admin console calls the Supabase `admin-grant` Edge Function when it is deployed and configured; never put an admin password or secret in frontend JavaScript.

The tactical operator source GLBs are static. The game adds a procedural weighted skeleton for visible limb movement and performed emotes; these deformations are approximations and do not replace authored motion-capture animation. Solo bots, loot, and battle-royale systems remain prototypes.
