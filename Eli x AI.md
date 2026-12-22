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
- GitHub Actions frontend build: passed (`npm ci` and `npm run build`).
- Supabase `admin-grant` Edge Function: deployed successfully as active version 15.
- Production Vercel deployment: not completed. The GitHub Actions deploy job cannot authenticate because the repository's `VERCEL_TOKEN` secret is empty/missing; the job fails at `vercel pull --environment=production` before building or deploying. Add a valid Vercel token as the GitHub Actions repository secret `VERCEL_TOKEN`, then rerun the production deploy workflow.
## 2026-12-20 — Immediate moderation kick

- Reduced signed-in account restriction polling to every 2 seconds while the game is open.
- When a ban or suspension is detected, the client immediately leaves its online duel/LAN room, stops the active match, hides match controls and results, and displays the full-screen account restriction notice.
- Restoring the account to active status clears the restriction notice on the next successful status check.
- The kick is client-enforced after the server records the moderation action; expected detection delay is up to approximately 2 seconds plus network latency. This does not make the current WebSocket/LAN game server authoritative, so a modified client or network-disconnected player cannot be forcibly disconnected server-side by this check alone.


## 2026-12-20 — Live SH/DP permission revocation

- Added an in-game permission refresh every 2.5 seconds for SH (Aim Lock) and DP (ESP).
- When an admin revokes one tool, that tool is disabled and its control is removed without requiring the player to refresh or restart.
- If all tool access is revoked, both features and the Elite Tools panel are removed. Newly granted access is also detected while the game remains open.
- Temporary network or function lookup failures do not automatically revoke access; the client waits for a successful permission response.
- GitHub commit: `01d695d7700eae710e3717f2d489d7e7e3810c9b`.
- Production deployment is still pending because Vercel previously rejected deployments after the daily free deployment quota was reached.

## Registered players list reliability — 2026-12-20
- Confirmed four registered accounts exist in `public.glow_profiles`; the moderation table currently has no restrictions recorded.
- Improved the admin client to accept the registered-player payload aliases and normalize UID/name/date/status fields before rendering.
- Improved admin Edge Function error handling so non-2xx responses show the server's actual error message instead of a generic SDK message.
- Updated `admin-grant` user-list response to include compatible `entries` and `players` arrays and an explicit total/source.
- Ban, unban, suspend, and restore actions remain protected by the signed admin session.


## 2026-12-20 — Registered-player Data API permission fix
- Diagnosed the registered-player list failure: the `service_role` database role did not have `SELECT` permission on `public.glow_profiles`, even though the four player records existed.
- Granted `SELECT` on `public.glow_profiles` to `service_role` only. No access was granted to `anon` or `authenticated`; row-level security remains enabled.
- Verified `has_table_privilege('service_role', 'public.glow_profiles', 'SELECT')` now returns true.
- This is a Supabase database permission fix; no frontend rebuild is required. Admin should refresh the Registered Players list and sign in again only if its admin session has expired.


## 2026-12-20 — Tactical operator and outfit skins
- Made the tactical male operator the default player character for new and existing profiles unless the player explicitly changes gender.
- Kept the procedural in-match character rig and its walk/run/jump animation so movement remains responsive on mobile.
- Added a lobby operator preview using the standing 3D tactical model, with subtle idle movement.
- Added an operator outfit store to the Vault: Shadow Operative (free/default), Crimson Strike, Arctic Phantom, Royal Gold, and Emerald Guard.
- Added per-account ownership and equipped outfit persistence, coin purchases, and matching suit/accent recolours on the playable character and lobby preview.
- GitHub commits: `4019112`, `18d1b24`, `6b2da56`, and `0750575`.


## 2026-12-20 — Armory expansion and Sweet Vibes weapon collection
- Expanded the Armory from four to ten weapons: Pulse Rifle, Viper SMG, Longshot DMR, Titan Shotgun, Pixie Sidearm, Comet Carbine, Sweetheart SR, Starfall Sniper, Bloom Blaster, and Guardian LMG.
- Added generated vector weapon-card artwork for new weapon previews without external image dependencies.
- Added shotgun spread/pellet behavior for Titan Shotgun and Bloom Blaster, including per-pellet damage and online shot messages.
- Added the Sweetheart Pop pink weapon finish and updates to the held weapon when a weapon skin is equipped.
- Added sweet pink/purple armory card styling while retaining the existing mobile layout and controls.
- GitHub commits: `fd536e7`, `6eacbd6`, and `ef23306`.


## 2026-12-20 — Lobby, operator orientation, and defense wall skin visual fixes
- Fixed the lobby showcase operator's yaw: the preview was being rotated to show the model's back; it now faces the lobby camera with a subtle idle turn.
- Replaced the purple lobby override with the intended midnight-teal, cyan, and royal-gold palette across the lobby panel, cards, play button, showcase, rank strip, and profile strip.
- Replaced the shared plain-white defense-wall preview with a distinct generated preview for Standard Barrier, Havoc X, Frost Guard, and Emerald Shield.
- Added corresponding in-world wall emblems/patterns so equipped wall skins look different during matches, and passed the selected skin ID through LAN wall placement messages so nearby players see the same design.
- GitHub commits: `5cc17d7c` (gameplay and visuals), `802eace6` (lobby theme).
- Build/deployment validation pending after push.


## 2026-12-20 — Operator showcase lighting and stage polish
- Improved the imported 3D operator's lobby presentation with stronger key/rim/fill lighting, soft shadow support, and a layered cyan/pink metallic display platform.
- Tuned the lobby avatar container so the 3D canvas stays visible as the main focal point on desktop and mobile instead of competing with the static portrait fallback.
- This is a lobby presentation enhancement only. The current imported GLB has no skeletal rig or embedded animation clips; in-match movement still uses the existing procedural runner until a properly rigged, animated character asset is integrated.


## 2026-12-20 — Replace static lobby preview with articulated player character
- Removed the unrigged static GLB from the lobby preview path; it could not provide real limb movement.
- Lobby now builds the same articulated procedural operator used by gameplay, including the equipped operator colour selection and held weapon.
- Lobby idle animation now drives the character's torso, arms and legs through the shared character rig instead of a floating/bobbing static mesh.
- Added tactical helmet, visor, side headset/rails, shoulder armour and front equipment pouches to improve the soldier silhouette.
- Skin refresh now rebuilds the articulated lobby character so the selected outfit colour is reflected immediately.


## 2026-12-20 — Match bot character model parity
- Replaced the primitive capsule-and-box bot visuals with the same articulated operator builder used by the local player.
- Bots now inherit the currently equipped operator outfit, gender/body proportions, tactical helmet, visor, headset, shoulder armour, equipment pouches, gloves, boots and weapon-holding rig.
- Bot locomotion and combat AI remain independent; the existing shared character animation now drives bot arms, legs and torso while they move and fire.
- New bots spawn with the shared player-style Pulse weapon visual and continue to swap weapon visuals when they collect loot.
- GitHub commit: `27c35ffc86ea8c2e1b242b1db43d454c93e5abe7`.


## 2026-12-20 — Premium weapon armory presentation
- Replaced the flat neon-outline drawings used by custom shop weapons with detailed metallic firearm illustrations: layered steel/polymer finishes, barrel and muzzle, stock, magazine, grip, sight/optic, rails, hardware and surface highlights.
- Added weapon-specific silhouettes for sidearm, carbine, shotgun, sniper and LMG categories while preserving weapon names, damage, prices, ownership and buy/equip logic.
- Upgraded the armory cards with larger weapon previews, deeper lighting/shadows, refined spacing and mobile-responsive sizing.
- GitHub commits: `5633e2132893267c501f986c2c5b3ee478f43694`, `4cb22d1bbbec2c8d6aaebdbd3b8081c08c5b118f`.


## 2026-12-20 — Third-person battle graphics and combat HUD refresh
- Tightened the over-the-shoulder camera framing and field of view so the operator occupies more of the screen during ground combat.
- Increased mobile render resolution and enabled a reduced-resolution real-time shadow map on mobile, with brighter natural lighting and softer distance fog.
- Added tactical field details to the shared player/bot operator model: plate-carrier webbing, extra pouches, shoulder protection, backpack roll, side kit, reinforced knee guards and boot soles. Bots continue to use the same player character builder and equipped operator skin.
- Added a live tactical minimap showing buildings, the safe-zone ring, the player heading and nearby landed bots, plus a kill counter.
- Reworked the mobile HUD toward a battle-royale layout: compact match counters, minimap, clearer health/shield bars, left movement joystick, right-side action cluster, prominent fire control and cleaner weapon/ammo panel.
- GitHub commits: `6aca4d029464feb2cc928e066051188b4d3f0666`, `e1a89f42cdee6d790c004ecd0d4a453ad4cee74f`, `88a78eefb21fdac0428a52539bca0b4f99c08bc0`, `a646d498590dd90bcbd0514c60ea30be670e73d6`.


## 2026-12-20 — Realism pass: operator materials and 3D lobby base
- Added generated PBR-style fabric, armor and rubber surface maps for the shared articulated operator rig; updated helmet and visor to clear-coated physical materials with metallic hardware.
- Added textured concrete and roof surfaces plus framed, mullioned reflective windows to battlefield buildings.
- Built a 3D military-base lobby backdrop with hangar facade, lit windows, shipping containers, guard tower, floodlights, supply crates and transport-aircraft silhouette around the existing operator stage.
- Tuned lobby renderer for sRGB output, ACES tone mapping and soft shadows; retained the same player rig for the lobby and bots.
- Important limitation: these are in-engine procedural textures and geometry, not newly imported photorealistic scanned assets or a third-party rigged soldier GLB. A truly AAA asset pass still requires licensed external rigged models and authored PBR texture sets.
- GitHub commits: `893abc33e1ed0712e9116f9cf8d855e36635f166`, `3b735c4d070506778b2439c2faccc723720217f0`.


## 2026-12-20 — Modular AAA mobile rendering foundation
- Added `src/rendering/mobile-renderer.js` with shared Low/Medium/High/Ultra renderer profiles, adaptive pixel-ratio caps, shadow-map policy, ACES filmic tone mapping and sRGB output.
- Added PBR material factories for weapon metal, operator cloth, armour and foliage, plus an animated Fresnel glow-wall shader.
- Integrated the rendering profiles into the match and lobby renderers and exposed `window.GlowRendering.setQuality('low'|'medium'|'high'|'ultra')` for runtime graphics selection.
- Added `docs/AAA-MOBILE-RENDERING.md` covering PBR map standards, weapon/character/foliage/terrain/water/glow-wall shader plans, lighting/post-processing, lobby art direction, LOD budgets, combat VFX, HUD, quality targets, offline/LAN constraints and acceptance checklist.
- Important scope note: this is the modular rendering foundation and technical-art specification. It does not by itself add photogrammetry assets, a new skinned AAA operator, full texture packs, SSAO/bloom, cascaded shadows, ASTC packaging, GPU-instanced foliage, or all weapon animation/VFX systems. Those remain staged asset/rendering work and must be device-tested.
- GitHub commits: `c71bb64a3a3eff4f4c8f5641abbc02516d7bc2c0`, `8c34ae83b4cdac761802cb2f5d42c0f814efcd12`, `87ccd70609e85faaf0c9c84d702cf433bc1b540e`.

- Follow-up correction: renamed the renderer-profile variable to avoid colliding with the existing player `renderProfile()` UI function, and restored the player profile refresh calls. This addresses the identifier collision found by the first GitHub build attempt; a fresh successful build has not yet been confirmed.


## 2026-12-20 — Mobile lag and lightweight graphics pass
- Changed touch-device graphics default to Low, with a conservative 0.62 base pixel ratio (further capped by device pixel ratio) and lower anisotropy/draw distance/foliage profile.
- Reduced the mobile render resolution multiplier and switched mobile rendering to a low-power GPU preference.
- Disabled real-time sun and lobby-operator shadows on mobile to reduce GPU shadow-pass cost; desktop shadow support remains available.
- Reduced mobile bot AI/animation update frequency slightly while preserving the existing bot roster and gameplay logic.
- Kept Medium/High/Ultra profiles available for devices with more GPU headroom.
- Performance changes are committed; actual FPS and thermal behaviour still need validation on the target Android device.


## 2026-12-20 — Second mobile performance optimisation
- Reduced repeated mobile scene work by checking building visibility only when the player may have changed buildings, and only changing child visibility on an actual building transition.
- Reduced camera collision raycast frequency on mobile and limited collision candidates to nearby top-level blockers, avoiding recursive raycasts through distant scene objects.
- Reduced mobile foliage animation updates and skipped wind transforms for distant foliage groups.
- Cached each bot's nearest loot search for short intervals instead of sorting the full loot list during every bot update.
- Slowed bot target reacquisition and reduced low-power bot update frequency while keeping the existing bot roster and match rules.
- GitHub commit: `eb4c2c0c5faea2b29e933ffb2c8b428f65d4aa67`.
- Device FPS, memory use and thermal behaviour still require validation on the target Android phone.


## 2026-12-20 — ESP performance, UID-exclusive weapon, and admin access clarity
- Throttled the DP ESP overlay to 160 ms on standard devices and 260 ms on low-power devices instead of recalculating it every rendered frame.
- Reused projection vectors, skipped targets beyond 80 world units and off-screen labels, and removed per-target screen-center tracer lines to reduce overlay CPU and allocations.
- Added the ROYAL 420 mythic rifle exclusively for player UID 3932473785, with 420 base damage and free ownership for that UID. Other UIDs cannot see or equip it, and it is excluded from ordinary loot.
- LAN shot messages carry weapon and sender UID metadata; incoming shot damage is capped at 70 normally and permits the 420 cap only for the matching UID and weapon identifier.
- Clarified the existing Admin Console SH/DP access controls: grant either tool to any numeric player UID, choose temporary or permanent access, view active grants, and revoke access.
- Device performance and multiplayer behaviour still require live testing.


## 2026-12-20 — Admin-managed ROYAL 420 access
- Added an independent ROYAL 420 permission checkbox to the Admin Console's UID access grant form.
- Admins can grant the 420-damage rifle to any UID with the same temporary/custom/permanent expiry options as SH/DP, see it in the active permissions list, and revoke the UID's permissions.
- Extended the secure admin Edge Function to read, list, grant and revoke the `royal420_enabled` permission using the existing protected admin session.
- Player clients now check their own server-side permission before showing or equipping ROYAL 420; the original owner UID remains entitled.
- Added database migration for the new permission column. Multiplayer clients accept the weapon identifier for the 420-damage cap; access to equip remains controlled by the server-verified player permission.


## 2026-12-20 — Weapon equip buttons on mobile
- Reworked the weapon selection cards so each weapon's action button appears on a dedicated full-width row underneath its artwork and details.
- Changed the mobile card layout to two balanced content columns with the equip/buy action spanning the full card width, preventing the action from being pushed off-screen on narrow displays.
- Kept the existing ownership, purchase, UID permission and equip logic unchanged.


## 2026-12-20 — Fix weapon equip actions
- Made every weapon card display a dedicated EQUIP button (including weapons that need to be purchased first).
- Fixed equip handling to update the selected weapon slot, loaded ammo, HUD and player character weapon immediately after selection.
- Disabled only the already-equipped weapon's button and improved touch hit-area behavior.


## 2026-12-20 — Dedicated Owned Weapons page
- Added a separate OWNED WEAPONS lobby page alongside the Weapon Store.
- The collection filters out unowned weapons and provides a dedicated EQUIP button for every weapon the player owns.
- Equipping from the collection refreshes the active weapon slot, ammo, HUD and held character weapon immediately.
- ROYAL 420 remains hidden unless the player has its owner or admin-granted access.
- Added an empty-collection message directing players to the Weapon Store.


## 2026-12-20 — Netlify startup troubleshooting
- Confirmed the Netlify production environment contains the Supabase URL and publishable key.
- Confirmed the latest manual Netlify deploy reused files from an earlier upload with the same commit, so it did not demonstrate that the current source was freshly built with the new environment values.
- Recorded this diagnostic change to trigger a new Git-connected production build and verify whether the Supabase configuration is embedded in the fresh Vite bundle.
- The permanent loading-screen issue remains unresolved until the fresh build and browser startup are verified.


## 2026-12-20 — Mobile bot rendering and app cache refresh

- Added a low-poly, shared-geometry bot visual path on low-power/mobile devices, replacing dozens of independently rendered character parts per bot with three shared meshes.
- Kept fully articulated bot models on desktop; bot AI, health, weapons, damage, drop flow and match count are unchanged.
- Bumped the service-worker shell cache version so clients discard the previous cached app shell and fetch the latest frontend files.
- Intended to reduce mobile GPU draw-call load and prevent stale cached startup assets. Actual FPS and Netlify startup still require live-device verification.


## 2026-12-20 — Weapon scope and mobile visual tuning

- Added a toggleable ADS scope overlay and camera zoom; sniper-class rifles receive stronger zoom than other weapons. Touch look uses the selected scope sensitivity while aiming.
- Slightly raised low/medium mobile render pixel-ratio presets and view distance while keeping mobile shadows disabled and foliage reduced to balance clarity and performance.
- Bumped the service-worker cache version so Netlify/Vercel clients fetch the updated UI and game code.
- Existing match, weapon damage, bot logic, accounts, Supabase integration and LAN code were not intentionally changed. Device FPS and scope behaviour require live testing.


## 2026-12-20 — Netlify Vite production build configuration

- Added `netlify.toml` to run `npm run build`, publish the Vite `dist` directory, and use Node.js 20 for production builds.
- Added an SPA fallback rewrite to `index.html` for client-side routes.
- Diagnosis: recent Netlify edge request logs showed the production page requesting raw `/src/game.js` and `/src/style.css`, rather than built assets. This is consistent with publishing the source tree instead of Vite's generated `dist` output.
- Netlify must perform a Git-connected build using this configuration; a raw source upload does not execute the Vite build.


## 2026-12-20 — Mobile scope, multi-touch firing, and right-side HUD layout
- Connected the scope control to the in-match aim toggle and kept its control available while the player moves or jumps.
- Changed touch firing to track the specific fire pointer, so touching the scope or another HUD control with a second finger does not cancel an ongoing shot. The player can scope and fire simultaneously while moving/jumping.
- Reorganized mobile combat actions into a compact right-side two-column cluster; placed scope directly beside the fire button and retained the movement joystick on the left. Added a narrower-screen layout.
- Gameplay and device-level multi-touch behaviour still need testing on the target phone.


## 2026-12-20 — Mobile combat lag reduction

- Reused shared player and bot bullet geometry/materials instead of creating new GPU resources for every shot.
- Changed bot projectile collision to test only the bot's intended target instead of scanning the full 49-bot roster on every projectile update.
- Reused each projectile's previous-position vector and replaced allocation-heavy segment-distance checks with scalar math.
- Preserved the 49-bot Royale roster, player projectile checks, weapon damage, and match rules.
- Device FPS and thermal performance still require validation on the target Android phone.
- GitHub commit: `6a41e2154caddfea129f1948c9437054963296b7`.

- Follow-up ESP optimisation: on low-power phones, refresh the DP overlay every 420 ms and clear its canvas only when the overlay becomes inactive, rather than clearing it on every rendered frame.
- Follow-up GitHub commit: `b127157296e3eda0f08d4af4d7843fe456e69434`.


## 2026-12-20 — Scope-aware SH aim lock

- Updated the SH aim-lock target selection to remain active while the scope is enabled, using a more precise scoped acquisition cone and a higher upper-body aim point.
- Kept support for both live bots and remote LAN players; the existing SH permission toggle still controls access.
- GitHub commit: `4110f81618af9e4a952905ca46e3ea5caedbf364`.
- Build and production deployment checks pending.


## 2026-12-20 — Scoped enemy camera lock

- Updated SH aim lock so the scoped camera centers on the selected enemy instead of leaving the scope reticle centered on the player’s normal view.
- Tightened scoped target acquisition and retained lock support for both live bots and remote LAN players; normal SH lock remains available when unscoped.
- The visible `Powered by Netlify` wording was not present in the current `index.html` source, so no unverified footer element was removed.
- GitHub commit: `c5aaa157440a27cc4b1e64c45dd42d09e94889c0`.
- Build and deployment checks pending.


## 2026-12-20 — Weapon audio restore and mobile performance pass

- Made gun audio reliably unlock on the first mobile pointer/touch interaction and strengthened the firing report with distinct rifle/sniper tonal profiles.
- Reduced low-end mobile scene cost: simplified ground geometry, removed mobile ground normal-map work, reduced decorative tree/bush/rock/grass instances, and disabled foliage animation on low-power devices.
- Reduced low-power bot AI update frequency while preserving the 49-bot battle royale population; lowered the low graphics pixel-ratio preset.
- Device FPS and audio playback still require real-phone testing; no measured FPS gain is claimed yet.
- Game code commit: `7edfed6ebfc28ad6785f0114e45b1b2126575ec1`.
- Renderer commit: `c0c0b73f8ffbc0fa77ec63ce7c39c570a02f4ec7`.


## 2026-12-20 — Deployment workflow authentication fix

- Updated the Vercel GitHub Actions commands to pass the configured `VERCEL_TOKEN` explicitly to `vercel pull`, `vercel build`, and `vercel deploy`; the previous workflow failed at `vercel pull` with “No existing credentials found”.
- Raised Vercel and Netlify build Node.js versions to 22 to match the current Supabase package engine requirement.
- GitHub commits: `2f9f75085fddcdf55b7795ed48310a7cb77c0e3e`, `bf6feaffdb7789296a1d5df388ee6c7b2e662216`.
- Netlify remains blocked until account build credits are available.


## 2026-12-20 — Scope aim-lock camera correction
- Fixed the scope camera staying in the normal third-person position while aim-lock is active: it now moves to a close first-person sight position and hides the local player model during that locked scope view so the avatar cannot sit in front of the enemy.
- Reordered aim-target selection before the camera follow update so the camera uses the newly selected target in the same frame.
- Source commit: `098e3208206732d7f7f059572beaefdb71e3ca0a`.
- Needs on-device gameplay verification; no claim of confirmed visual lock until tested.


## 2026-12-20 — Mobile bot character and ESP correction
- Replaced the three-shape mobile bot placeholder with a lightweight articulated operator: separate torso/arm/leg joints, helmeted head, armour plate, pouches, backpack and held weapon.
- Reused shared low-poly geometry and materials across mobile bots so they retain a recognisable player-character silhouette without restoring the full high-draw-call desktop model.
- Updated DP ESP to project each target's actual 3D model bounds into screen space instead of assuming fixed head and foot coordinates; added clearer target labels and health bars and included landed/airborne bots while excluding bots still inside the transport plane.
- Increased ESP refresh responsiveness while keeping it throttled on low-power devices.
- GitHub game commit: `9a575450ec6364b6e5d0f47b98509153ba30bfea`.
- Build, live deployment, visual appearance and phone performance still require verification.


## 2026-12-20 — Fair body-focused scope aim assist
- Added scope-only aim assist for all players, independent of SH/DP account permissions.
- The assist gently favours a visible enemy's torso within a narrow cone and range, and supports both bots and remote duel players.
- Added line-of-sight checks against map blockers and deployed defence walls; it does not lead/predict enemy movement, so strafing, jumping and taking cover can break the assist.
- The camera sight direction and shot aim receive a limited blend toward the target rather than an instant hard lock.
- Source commit: `125151059105ac62ba0c161f3c8b9235ff493f35`.
- Requires live gameplay/device testing to tune the strength and confirm the sight feel.


## 2026-12-20 — Vercel CLI deployment workflow repair
- Updated the GitHub Actions production deploy workflow from Vercel CLI 41.7.2 to 47.2.2 after Vercel rejected the old CLI at deploy time (the build itself succeeded).
- Workflow commit: `1a4290e94f444a6294b29b3d71013220f8ae58e4`.
- Awaiting a fresh workflow run to verify production deployment.


## 2026-12-20 — Vercel CLI version pin corrected
- Deployment check showed the previous workflow failed before build because Vercel CLI version 47.2.2 was not published in npm (ETARGET).
- Changed the workflow to install `vercel@latest`, following the current Vercel CLI installation guidance.
- Workflow commit: `a12cf7308b5c834ff234a34d0b87bbf665ee4028`.
- Awaiting the resulting production deployment run.


## 2026-12-20 — Standard body scope assist and round crosshair
- Reworked ordinary scoped aim assist to acquire visible living enemies within a wider 12-degree cone and aim at the torso/body point, reacquiring each frame so movement and cover can still break the assist.
- Kept authorised SH head-lock separate; ordinary body assist is bypassed when authorised head-lock is active.
- Updated the HUD reticle to a compact circular Free Fire-inspired crosshair with a centre dot and short cardinal ticks.
- Commits: game `38e2ca919ea5c44fc09ce52e95b121d5cde903b3`; crosshair `119492a01047568e3f7b6a6074ace309719667e3`.


## 2026-12-20 — DP ESP tracer correction

- Added a visible screen-space tracer from the lower HUD edge to each visible enemy's projected feet, using the same colour as the ESP box.
- Kept tracers clipped to the viewport and included for both bots and live remote LAN players; tracer rendering is part of the existing DP toggle and throttling.
- Preserved ordinary scope body assist and the separately permission-gated SH scoped head-lock; ordinary assist does not require SH/DP access.
- GitHub game commit: `2c655fc9837dedf808c17d31ae49663286bfb013`.
- Requires live gameplay verification, especially tracer alignment while the camera and targets move.


## 2026-12-20 — UID and password account security

- Added a secure Supabase Edge Function for setting a password on the currently authenticated player account and signing in on another device using player UID + password. Password verification is handled by Supabase Auth; the game does not store plaintext passwords.
- Added Account Security / Create or Update Password to Game Settings for existing players.
- Added Create Account and Login with UID modes to the welcome screen. Duplicate player names now direct the player to UID/password login rather than creating a second profile.
- Changed startup so a saved UID without a valid online session is prompted for login instead of automatically opening the account. Existing same-device offline play remains available when disconnected.
- Existing anonymous accounts keep their UID, profile, wallet and rankings when the owner creates a password. New accounts can continue as guests until they choose to set a password.
- Supabase project: `rondbenzfxjchuwnxqfr` (ACTIVE_HEALTHY); Edge Function `player-account` deployed, version 1.
- Password login requires Supabase Email/Password provider to be enabled. Full cross-device login and legacy-account migration still need an end-to-end test with a player-created password.


## 2026-12-20 — Admin player password recovery

- Added a password-reset action to each registered player row in the admin console. Admins can search by UID/name, confirm the reset, and generate a strong temporary password.
- The admin panel displays the temporary password once after a successful reset and offers a copy action; the old password is invalidated. Passwords are not stored or retrievable in plaintext.
- Added a server-side admin-session-protected action in the Supabase `admin-grant` Edge Function. It resolves the profile UID to its Supabase Auth user and updates the password through Supabase Admin Auth.
- The player can use their UID and temporary password on another device, then should change it in Settings.
- Requires an end-to-end test with a test player account; no player's password was reset during implementation.


## 2026-12-20 — Fix player password saving for guest sessions

- Investigated repeated HTTP 401 responses from the `player-account` Edge Function when players saved a password.
- Supabase logs showed the previous `auth.getUser(accessToken)` validation calling Auth's user endpoint and receiving `403 session_not_found` for anonymous guest sessions.
- Updated the function to verify the signed access token with `auth.getClaims(token)`, then retrieve the authoritative Auth user by the verified subject using `admin.getUserById`. The player UID is still resolved from the server-side `glow_profiles` row; no user-editable JWT metadata is used for authorization.
- Deployed Supabase Edge Function `player-account` version 2 and added its source to `supabase/functions/player-account/index.ts`.
- Needs a real player password-save and UID/password login test after deployment; no player password was changed by this fix.


## 2026-12-20 — Fix live account ban enforcement

- Fixed the signed-in account-status check used by the Admin Console ban/suspension system. It now verifies the bearer JWT with Supabase Auth `getClaims`, then retrieves the authoritative Auth user by the verified subject instead of relying on the session-dependent `getUser(accessToken)` endpoint.
- This addresses valid anonymous guest sessions being rejected by the Auth user endpoint, which caused the 2-second in-match moderation polling to silently fail and leave banned players in an active match.
- Kept the existing 2-second account-status polling and immediate match/online-room termination behaviour: once a ban or suspension is detected, the player is removed from the active session and shown the full-screen restriction notice.
- Supabase `admin-grant` Edge Function updated; real in-match player test is still required to confirm end-to-end behaviour.


## 2026-12-20 — Balanced graphics default and quality control

- Added a dedicated Balanced renderer preset between Performance/Low and Medium, using a moderate pixel ratio, reduced foliage density, shorter view distance, no real-time shadows and conservative texture filtering.
- Changed the default mobile gameplay and lobby renderer to Balanced while retaining saved player choice across sessions.
- Added a Graphics Quality selector in Game Settings with Performance, Balanced, Medium, High and Ultra options.
- Quality changes apply to both the match renderer and lobby character renderer and persist locally on the device.
- Existing gameplay systems and match rules are unchanged. Actual frame rate, visual quality and thermal behaviour still require testing on the target Android phone.

- Follow-up: Balanced is also the default on desktop-class devices unless a player selects another preset; the settings selector and actual renderer profile stay aligned.
- Follow-up game commit: `d7c4ba65bfefbf1c7c2d072aa8425e880ca89637`.


## 2026-12-20 — Free Fire-inspired lobby and friends rail

- Reorganised the lobby into a three-column command layout: deployment and customization tools on the left, the operator showcase in the centre, and a dedicated friends panel on the right.
- The right panel displays the live friend count and the existing friend list, with an invite action for each friend and a refresh control. The full Add / Manage Friends screen remains available for UID search, requests and incoming invitations.
- Kept the existing private 1v1 invite flow and clearly labelled its invite action as 1V1; general squad/party invitations are not implemented by the existing friends backend yet.
- Existing character showcase and lobby rendering are retained; visual and responsive layout still need testing on the target Android device.

## 2026-12-20 — Adaptive mobile frame pacing and resolution

- Replaced the fixed 30 FPS cap on mobile with a 45 FPS target and automatic frame skipping when the device cannot keep up; desktop remains targeted at 60 FPS.
- Added a rolling render-cost monitor. If rendering stays heavy, mobile pacing drops to 30 FPS and render resolution steps down gradually; when the GPU has sustained headroom, it returns to 45 FPS and restores resolution in small steps.
- Simulation delta continues to account for elapsed time across skipped frames, with the existing safety cap retained.
- This is adaptive load control, not a guarantee of higher FPS; actual smoothness and thermal behaviour need testing on the target Android device.
- Source commit: 9fe3bff4d5da2040d8ffea8f62b9e4ec1854a23f.

## 2026-12-20 — Configurable account ban duration

- Added admin ban-duration choices: 1 day, 2 days, 3 days, 1 week (7 days), or permanent.
- Timed bans store a server-side expiry timestamp and automatically restore account access when the expiry passes.
- Kept the existing LIFT BAN / restore controls; admins can still revoke a ban immediately regardless of its selected duration.
- Suspensions remain permanent unless manually restored, preserving existing suspension behaviour.
- Added expiry information to the registered-player admin list.
- Source commits: 3a95abe1aff39f32a7b1467e4bce96984e1ba7e0, 87634626ecf691366d26d727ad53579e34bc842a, a9cbfabc5192639f1df2b18733e3ad105547c469.

## 2026-12-20 — Maximum-graphics performance optimization
- Changed the main WebGL renderer preference from low-power to high-performance so supported mobile GPUs can use their faster rendering path.
- Connected adaptive mobile render resolution to the selected graphics preset instead of capping every mobile preset at the Balanced resolution.
- Expanded adaptive resolution recovery range and made it step down gradually under sustained rendering pressure, preserving the selected visual preset while scaling pixel workload dynamically.
- Capped the separate lobby character preview renderer at 30 FPS so it does not compete with the main scene for GPU time while the lobby is open.
- This is a performance optimization, not a guarantee of zero lag; actual results still require testing on the target Android device.

## 2026-12-20 — Mobile terrain optimization and ban countdown notice
- Reduced mobile battlefield terrain mesh subdivisions and the number of decorative trees, bushes, rocks and grass instances to lower GPU workload on lower-end phones.
- Kept the main camera far plane and combat sight distance unchanged so the reduced scenery workload does not intentionally shorten player visibility.
- Updated the player-side account restriction notice to show temporary ban time remaining and its expiry date; permanent bans now explicitly say they have no automatic expiry.
- Performance and display behavior still require testing on physical Android devices.

## 2026-12-20 — Whole-frame mobile performance governor

- Extended adaptive mobile performance monitoring beyond renderer submission time to include the main gameplay update and render workload, so CPU-heavy bot simulation frames can also trigger the 30 FPS fallback and gradual resolution reduction.
- Mobile DP/ESP overlay refresh is now throttled to 420 ms on low-power devices, reducing repeated 3D bounds projection and canvas drawing while retaining the overlay.
- Reduced the separate lobby character preview refresh from 30 FPS to 24 FPS on mobile to leave more GPU time for gameplay and touch responsiveness.
- The 45 FPS target and gradual recovery remain available when both frame and render workloads have sustained headroom.
- Actual FPS, input latency, heat and battery use still need measurement on the target Android phone; zero lag is not guaranteed.
- Game code commit: 1af9fdb5a647ffe97e130d0e92db8e31942d7757.

## 2026-12-20 — Password reset clarity and compact account creation

- Improved the admin reset-password result to clearly identify the player UID and generated temporary password, and explain that the old password stops working.
- The player must sign in with their existing UID and the displayed temporary password, then change it from Settings. Admin should share the temporary password privately.
- Made the initial account screen responsive to short, narrow Android viewports with compact spacing, smaller adaptive headings and inputs, and safe internal scrolling only when the screen is exceptionally short.
- Game code commit: da4ef14c60d53118beb27e972670497a040c8e08.
- Styling commit: a0150e3d6e18cf5fd90f7cc64320620be5fe822d.
- Physical testing on multiple DPI settings is still required.


## 2026-12-20 — Repair admin-generated player password reset

- Found the root cause: the admin UI called `user-password-reset`, but the deployed `admin-grant` Edge Function had no handler for that action, so no password update was being performed.
- Added a server-side, admin-session-protected handler that resolves the registered UID to its Supabase Auth user and updates the password through Supabase Admin Auth; it returns success only after the update succeeds.
- Moved the generated password into a prominent, full-width result panel at the top of the registered-player list, with the UID, explicit login instructions and a copy button; added a clipboard fallback for browsers that block the Clipboard API.
- Only the Vercel deployment is requested for this repair. The updated Edge Function must also be deployed to Supabase for the password reset action to work; Vercel hosts the client UI and cannot deploy that backend function by itself.
- Source updates and production verification pending.


## 2026-12-20 — Compact narrow-screen Android layout (360 DPI request)

- Added narrow-screen touch-device responsive overrides for 430px and 360px CSS viewport widths.
- Reduced lobby panel width/padding, three-column side spacing, card dimensions, typography and menu gaps so the lobby fits narrow phone viewports without horizontal overflow.
- Reduced modal, admin, friends, inventory, weapon-card and queue-panel padding/widths; tightened combat HUD control footprints and repositioned touch controls for narrow screens.
- These are viewport-width responsive rules; Android's 360 DPI setting is physical density and does not directly equal CSS viewport width. Verify on the user's Oppo at its actual display/zoom settings before claiming perfect fit.
- Vercel-only deployment requested; Netlify intentionally not deployed.


## 2026-12-20 — Reliable incoming 1v1 invitations

- Made the pending-invitation database queue the source of truth and added a five-second foreground refresh, so recipients still see invitations when a Realtime broadcast is missed or reconnects.
- Added non-overlapping refresh protection and a subscription-state alert; incoming invite broadcasts still open the friends panel immediately.
- Made the live broadcast best-effort after the database invite is saved, preventing a transient Realtime failure from falsely reporting that a persisted invitation failed to send.
- GitHub source commit: 3e873c0a2eb7c4b9fc8bb536829faafc789ad392.
- Requires two-account live testing to verify the recipient sees and joins the invitation end to end.

- Follow-up: the friends/invites panel now opens automatically when a newly detected pending invite appears, including one discovered by the five-second refresh after a missed live alert. Source commit: `c34d6c13c7553f34d273249e3336a7eb369f6229`.


## 2026-12-20 — Complete friend requests and automatic online battlefield launch

- Strengthened UID-based friend requests: successful database requests no longer appear failed just because a Realtime alert could not be delivered; recipients still discover them through periodic refresh.
- Added a Sent Friend Requests section so players can see requests they have sent and whether they are still pending; incoming requests automatically open the Friends panel and can be accepted or declined.
- Added the authenticated Supabase RPC `glow_list_sent_friend_requests()` and applied its migration successfully.
- Improved online matchmaking launch: the host retries the battlefield-start broadcast until the guest acknowledges it, reducing the chance that one player remains on the matchmaking/cancel screen after an opponent is found. The host also transitions directly into the battlefield.
- GitHub source commits: `6d4b411869f19b6b1ff72c7ac4928daf62546d55`, `ec1737df293cd948dfc8c161e59e0ae121846522`, `a521d9c93c1bdaa76e623f05fea76184741c48d3`, `664eb38d000ce219ddd97f3d7dbe75fdb43b2873`, `47cc8bd9a8c2d514448b3786fb6b922a6672ded6`, `f355ab8de4072a10acf0c74d63068a250f2c1628`.
- Supabase migration applied successfully. Two-account friend-request and matchmaking launch testing is still required; deployment to the live site is not yet verified.


## 2026-12-20 — Non-blocking 1v1 invitations during active matches

- Changed incoming 1v1 invitations received during gameplay to appear in a compact floating prompt instead of opening the full Friends modal over the battlefield.
- The player can ACCEPT to leave the current match and join the inviter's private 1v1 lobby, or REJECT to dismiss the invite and continue the current match.
- Accept/reject actions update the persisted invitation response; the prompt does not take over gameplay controls.
- Added responsive styling for narrow mobile screens.
- Source commits: `d899d025971e175d06f13c41d1ed29c34ae01c55`, `91c0b274a286dcb5591aabbfc42131b05f024ba8`, `9f5efa82b18e0c19b6b4315efe0caa5062d1dc10`.
- Requires two-account testing while the recipient is actively in a match. Deployment to production is not yet verified.


## 2026-12-20 — Reliable 1v1 start and friend team parties

- Made the host's start control explicitly appear when a friend accepts a 1v1 invitation or the second player is present in the lobby; it now clearly reads START 1V1 MATCH.
- Added a separate INVITE TEAM action. Team invitations display a compact JOIN TEAM / REJECT prompt; accepting during a match leaves the current match, while rejecting keeps the player in it.
- Added a team lobby leader control for Frontier Royale or Team Clash, with a Ranked toggle. The leader broadcasts the selected mode so both clients enter the same playlist.
- Added a party-match flag to prevent friendly-fire damage from the invited teammate. Each player's ranked result is still recorded to their own profile.
- Team invites are currently live-session Realtime invitations and require the friend to be online. This is a two-player party, not a full multi-member squad; authoritative online matchmaking, AI squadmates, and two-device end-to-end testing remain outstanding.
- Source commits: `3d0eee15f2e815eb980ad78a1fbb2eb1869398c7`, `55f88c7b41d8c8efe5463120b8c57a60ca668013`, `96d1b4ef8cb2da3847399740e45c4b9898bacea1`, and `8dd9c4c0095375e72c04c27c98d03d1ab37b0697`.

- Follow-up commit: `55f88c7b41d8c8efe5463120b8c57a60ca668013` enables local AI opponents in each player's party match, while the invited human teammate remains visible and protected from friendly fire. The AI opponents are client-local rather than a shared server-authoritative bot population.


## 2026-12-20 — Admin rank grants, responsive Glow Walls, and faster aircraft drop

- Added an admin-only rank grant control that looks up a registered player by UID and adds validated RP to the selected Lone Operative, Team Clash, or Frontier Royale ranking. The authenticated admin Edge Function updates the authoritative `glow_profiles.rankings` JSON object without changing other modes.
- Added adaptive Glow Wall descent speed: consecutive taps increase the next wall's descent speed from 24 up to 78 world units per second. The speed is included in network wall messages so remote players see the same descent timing.
- Reduced the aircraft departure countdown from 42 seconds to 15 seconds and moved bot eject scheduling into that shorter window. Players retain manual TAP TO EJECT control.
- Physical two-account / two-device testing and deployment of the updated Supabase `admin-grant` Edge Function are still required before admin rank grants are live.


## 2026-12-20 — Unlimited ammunition, No Reload, and Aim Kill permissions
- All weapons now have unlimited reserve ammunition across game modes; magazines can reload from the unlimited reserve.
- Added an NR secret-tool toggle that instantly refills the magazine and removes reload delay for players with permission.
- Added an AK secret-tool toggle that locks aim to an enemy head and applies one-shot damage when the target is acquired.
- Admin UID access form now grants/revokes NR and AK alongside SH, DP, and ROYAL 420, with existing expiry controls.
- Edge Function access checks return NR/AK flags and enforce them on remote Aim Kill damage.
- Requires the matching Supabase migration and deployment, then gameplay testing on two devices.

## 2026-12-20 — Verify and expose secret-tool permissions in admin list
- Confirmed the existing game source includes unlimited reserve ammunition across modes, the permission-gated NR no-reload toggle, the permission-gated AK head-lock one-shot option, and UID-based timed/permanent grant and revoke controls.
- Confirmed the Supabase `glow_combat_access` table has the `nr_enabled` and `ak_enabled` columns and the migration is applied.
- Fixed the admin access-list query to return NR and AK flags so granted permissions display correctly in the admin panel.
- Deployed Supabase `admin-grant` Edge Function version 24. GitHub source commit: `2dfafead3863d6a7ed81282b05a33c503fb310cd`.
- Gameplay and two-account permission checks still need live testing.


## 2026-12-20 — Aim Kill target validation

- Reviewed the Aim Kill / head-lock implementation and tightened target acquisition.
- Aim lock now considers only visible, alive, landed bots and visible, alive remote players while a match is running.
- Targets behind deployed gloo walls or world camera-blocker geometry are excluded, preventing the lock from selecting hidden or obstructed opponents.
- Existing authorised access checks and high-damage Aim Kill behavior remain in place.
- Source commit: `9f3827113fa0ced10a1b5287a7885f4a5e22f5d8`.
- Requires live gameplay testing in offline and two-account online matches; production deployment is not verified.


## 2026-12-21 — Performance-based ranked match points

- Replaced the fixed 40 RP win cap with a performance-based result calculation.
- Ranked rewards now scale with eliminations (up to 40 bonus RP), damage dealt (up to 30), survival time (up to 20), participation, and match victory.
- Added a modest multiplier for higher-ranked lobbies, reflecting the increased difficulty of competing at higher tiers.
- Strong performances can earn meaningful RP even in a loss; poor performances no longer receive the same reward as high-impact matches.
- Rank results continue to update the selected playlist ranking only.
- Requires gameplay testing across different kill counts, damage totals, survival times, and rank tiers; production deployment is not verified.


## 2026-12-21 — Admin rank selection and rank-save diagnostics

- Replaced the admin rank-point amount field with a rank-name selector. Admins can enter a UID, choose the playlist, then assign Gold, Master, Heroic, Grandmaster, or a Grandmaster star tier directly.
- Extended ranked tier definitions consistently in the player UI and server-side rank handler.
- Hardened rank updates by requesting the updated profile row back from Supabase, detecting zero-row updates, and returning the underlying database error rather than the previous generic save-failed message.
- Deployed the updated admin-grant Edge Function; production client UI still requires deployment before the new rank selector appears.


## 2026-12-21 — Persistent, atomic rank saving

- Added database-side atomic rank update functions for admin rank assignment and ranked match RP changes. Each update changes only the selected playlist key in the JSONB rankings column, preserving the player's other mode ranks.
- Ranked match results now sync through an authenticated database function instead of writing the entire potentially stale local rankings object, preventing an older client from resetting ranks assigned by an admin or earned in another mode.
- Admin rank assignment now uses the service-role-only database function and returns database errors when a save fails.
- Applied the Supabase migration and deployed admin-grant Edge Function; client match-result sync code is pushed to GitHub and requires the website production deployment to take effect.

## 2026-12-21 — Multi-player friend team lobby and accepted-invite start flow

- Kept the private 1v1 invitation path: once the invited friend accepts and joins the room, the host's hidden invite/start control is revealed as **START 1V1 MATCH**.
- Improved team invitations so the host can reuse one team room and invite up to three friends (four players total) instead of creating a separate two-player room for every invite.
- Once a team invite is accepted, the host sees the start control and can choose Frontier Royale or Team Clash plus the Ranked setting before starting; all joined players receive the same selected mode.
- Added connected-player count and a four-player capacity check, and updated lobby copy to explain both match types.
- GitHub source commit: `003dd14bb3d1732a9e7cd7d53771ee37fa112c7f`.
- Requires live two-to-four-account testing. Vercel production deployment and verification are still pending.

## 2026-12-21 — Repair friend-match start controls and live admin rank updates

- Fixed a lobby initialization race where the host could receive the accepted-friend / presence signal before the start button was mounted, then hide the button afterward. The lobby now re-checks connected players after mounting and reveals **START 1V1 MATCH** or **START TEAM MATCH** when a second player is already present.
- Kept the team mode and ranked controls visible for party lobbies and retained the four-player limit.
- Added live rank synchronization for signed-in players: Supabase Realtime listens for updates to that player's `glow_profiles` row, and a four-second polling fallback covers missed Realtime events or reconnects. The rank strip updates without requiring a page refresh.
- GitHub source changes are pending deployment and require two-account 1v1/team testing plus a live admin rank-change test.


## 2026-12-21 — Wider friends rail and compact Android layout

- Widened the right-side friends rail on narrow touch-screen viewports by reallocating lobby grid space from the side navigation and central showcase.
- Improved friend names, invite actions, counts and the manage-friends control so text wraps safely rather than overflowing at compact widths.
- Made lobby and modal sections constrain themselves to the actual CSS viewport, with independent vertical scrolling and horizontal overflow protection.
- Added tighter 360px viewport overrides while retaining the central operator showcase and touch controls.
- Android's 360 DPI setting does not map directly to 360 CSS pixels; responsive behavior is based on the viewport reported by the browser. Physical-device fit still needs confirmation on the user's phone.


## 2026-12-21 — Compact ranked match result screen

- Reduced the end-of-match panel width, padding, heading and match-summary text so the result screen takes up less space.
- Tightened the ranked result card, rank tier, RP reward, points, progress bar and next-tier text while keeping all rank information visible.
- Made the Play Again and Back to Lobby actions full-width compact controls on narrow Android screens.
- CSS commit: 4407a20645bb1cf6edeef7e285b1aee40bb2c90f.
- Production deployment and physical-device fit are not yet verified.


## 2026-12-21 — Free Fire-style quick 1v1 friend action

- Replaced the two large invite buttons in the lobby friend list with one compact circular plus action beside each player's name.
- Tapping plus creates the private 1v1 lobby and sends the invitation to that friend.
- When the friend accepts and joins the lobby, the inviter's plus icon changes to a play icon (▶) to clearly indicate START; tapping it broadcasts the start signal and launches the 1v1 for both players.
- Kept the separate team-lobby flow and the existing incoming invitation accept/reject prompt.
- Source commits: `0805fceab87c4e7c69586030275c6ec001dec983` (friend invite/start behavior) and `5888975f8a5f17a64e5556a1d1c882a6b01a8af1` (friend-row styling).
- Requires two-account live testing; production deployment is not yet verified.


## 2026-12-21 — Lightweight mobile rendering and automatic frame skipping

- Changed the default graphics preset to Low on touch-screen devices while preserving a player's saved graphics selection.
- Reduced mobile render pixel-ratio budgets across Low, Balanced, Medium and High presets to lower GPU fill-rate, memory bandwidth and heat; shadows remain disabled on mobile presets.
- Strengthened the automatic frame-skip governor: it now adapts mobile rendering between 30, 40 and 45 FPS based on sustained GPU and whole-frame workload, instead of only switching between 30 and 45 FPS.
- When the device is overloaded, the governor lowers render resolution more quickly (down to a 0.48 scale), then gradually restores resolution after sustained headroom. Skipped-frame and current-performance values are exposed through `window.GlowPerformance` for diagnostics.
- This reduces rendering workload but cannot guarantee zero lag; network latency, device thermal throttling and backend load are separate factors. Physical Android testing is still required.

## 2026-12-21 — H-key Elite Tools toggle, faster movement, and brighter battlefield

- Added a persistent **H** button beside the Elite Tools panel. Tapping it or pressing the **H** key hides and reopens the same panel; the toggle stays visible while the panel is hidden.
- Increased the base player movement speed by 20% while retaining the existing crouch, prone, sprint, and Swift-skill multipliers.
- Brightened the battlefield with increased renderer exposure, hemisphere fill light, and directional sunlight.
- Changes are committed to GitHub main. They have not been built or physically tested on Android yet.

## 2026-12-21 — Reduce intermittent mobile slowdown

- Reduced the mobile Frontier Royale bot population from 49 to 26 to lower AI and draw-call workload on phones; non-mobile bot counts are unchanged.
- Slowed background bot decision updates slightly on low-power devices while keeping player controls and core match updates on the main frame loop.
- Made the mobile performance governor react sooner to sustained overload, reduce render resolution further when necessary, and fall back to 30 or 24 FPS instead of letting overloaded rendering drag the whole match down.
- Restores 45 FPS and resolution gradually when performance headroom returns. This is a workload reduction, not a guarantee of zero lag; real-device testing remains necessary.
- Follow-up fix: the adaptive fallback now steps down in stages (45/36 → 30 → 24 FPS) without resetting its overload timer in a way that could prevent the 24 FPS fallback from engaging. Source commit: `01cbb530e19fea4707504e4191f2026a5bb428bc`.



## 2026-12-21 — 60 FPS mobile target and loading-screen credit spacing

- Raised the mobile frame-rate target from 45 FPS to 60 FPS so capable phones can use a higher refresh rate.
- Kept adaptive fallback levels at 48, 36, 30 and 24 FPS when sustained render or frame workload is too high; the governor lowers render resolution under pressure and restores it gradually after performance headroom returns.
- Reworked the “MADE WITH LOVE BY ELIZZY” loading credit into a centered, compact pill with a reserved bottom position, constrained width and short-landscape spacing to prevent it colliding with the loading brand, progress bar or status text.
- Device refresh-rate limits, heat and GPU capability still determine the actual FPS; 60 FPS is a target, not a guarantee. Physical Android testing remains required.

## 2026-12-21 — 30-player battle modes

- Set Lone Operative, Team Clash, and Frontier Royale to spawn 29 AI opponents alongside the local player, for a 30-player battle.
- Kept the private duel playlist's existing bot count unchanged so 1v1 friend matches retain their separate format.
- Mobile and desktop use the same 30-player target for the three main battle playlists; actual performance still needs testing on Android.
- Source commit: 75cdc4b09f2fafa25cf7950a8e0172b74a04f019.

## 2026-12-21 — Team mode selection, Aim Kill tracking and mobile AI optimisation
- Updated accepted friend-party lobbies so the host's START button first opens the mode selector, then START MATCH broadcasts the selected mode to the whole team room.
- Added all three mode choices to the party selector: Lone Operative, Team Clash and Frontier Royale.
- Strengthened Aim Kill target acquisition with a wider acquisition cone and range, a head-level target point, and retained line-of-sight checks against world blockers and deployed gloo walls.
- Reduced Aim Kill visibility-raycast frequency by reacquiring on alternate frames.
- Changed bot target distance comparisons to squared distances to avoid repeated square-root calculations during AI target selection.
- Build and live multiplayer/device validation are recorded separately after testing.


## 2026-12-21 — Screenshot-inspired mobile graphics and frame pacing

- Tuned the mobile rendering presets toward a clearer, softer daylight palette while keeping mobile shadow maps disabled to avoid a large GPU cost.
- Raised the minimum mobile render scale slightly and changed capable touch devices from the very-low preset to balanced, with a conservative mobile pixel-ratio cap.
- Matched the battlefield sky/fog to a lighter blue-grey daylight tone similar to the supplied reference screenshot.
- Reduced the low-power bot update interval from 0.60s to 0.28s to make bot movement and combat decisions feel less visibly stalled while retaining reduced CPU load.
- This is a rendering/performance tuning pass, not a claim of guaranteed FPS on every phone; real-device profiling remains necessary.


## 2026-12-21 — Mobile frame pacing and network resilience pass

- Reduced mobile render pixel-ratio ceiling to 0.65 to lower GPU fill cost on entry-level phones.
- Throttled combat minimap drawing to 10 FPS on mobile and lobby avatar rendering to 12 FPS, leaving the main scene and local player input responsive.
- Raised the sustained-overload frame-rate floor from 24 to 30 FPS to avoid the most severe low-FPS step-down; adaptive resolution remains enabled.
- Local movement and bot simulation remain client-side; these changes reduce local rendering work but cannot eliminate latency caused by a weak connection to remote multiplayer peers.
- Device FPS and poor-network multiplayer behaviour still require on-device testing.


## 2026-12-21 — 120 FPS adaptive target
- Raised the mobile game frame pacing target from 60 FPS to 120 FPS on displays that support it.
- Tightened adaptive GPU/frame-time thresholds and added a 90 FPS intermediate fallback, with further reductions under sustained load to protect responsiveness on weaker phones.
- The browser/device refresh rate and hardware still determine achievable FPS; 120 FPS is a target, not a guarantee.
- Changes remain local and unpushed pending the user's explicit push command.


## 2026-12-21 — Friend match choice and 1v1 round presentation
- Added a shared post-invite lobby choice so accepted friends can select a private 1v1 or a team lobby. Team mode selection continues to offer Lone Operative, Team Clash, and Frontier Royale.
- Added a prominent Free Fire-inspired 1v1 score strip with round number and leading-player label.
- Added a brief operator fall-over pose on local/remote 1v1 elimination before the next round reset.
- Build and multiplayer end-to-end behaviour still require validation; changes remain local pending explicit push approval.

## 2026-12-21 — Low-poly industrial yard art direction

- Added a compact low-poly industrial yard set around the battlefield: asphalt road markings, concrete perimeter wall with yellow/black hazard blocks, corrugated shipping container, block-built brick/tan buildings with warm windows, street lamps, blue barrels, and faceted trees.
- Brightened the outdoor sky/fog palette to match the supplied daytime reference and kept the new set dressing to simple primitives with reduced prop counts in low-power mode.
- The supplied images were used as visual references; the environment is recreated with in-game geometry rather than importing the generated pictures as textures or character models.
- Build and automated tests pass. Visual balance and collision placement still need an in-game device check. Changes remain local and unpushed.
- Restyled the local player rig toward the supplied black-suit character reference: black clothing, light shirt/cuffs and hands, black hair, and no visible helmet. Existing procedural animation and weapon rig remain in place.

## 2026-12-22 — Mobile frame-pacing and GPU-load pass
- Set mobile rendering to a stable 60 FPS target instead of chasing 120 FPS on devices that may not sustain it.
- Reduced mobile pixel-ratio presets and capped mobile renderer pixel ratio at 0.52 to lower GPU fill-rate and heat.
- Reduced low/balanced/medium foliage density and camera draw distance to lower scene workload.
- Made adaptive resolution reduction respond more strongly to sustained overload while preserving a minimum quality floor.
- Goal: steadier frame pacing on older Android phones; actual performance still depends on device thermals, GPU, and browser.


## 2026-12-22 — Mobile performance tuning
- Reduced mobile rendering pixel-ratio presets (low 0.34, balanced 0.42, medium 0.52) to reduce GPU fill-rate pressure.
- Reduced mobile foliage density targets and far-distance profile values; mobile devices with up to 4 GB memory or 6 CPU cores now default to the low preset for steadier frame pacing.
- This is a performance-first trade-off: slightly less distant detail in exchange for smoother gameplay on lower-powered phones. Actual FPS still depends on device temperature, GPU load, and browser limits.
