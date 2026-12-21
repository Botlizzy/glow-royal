≤◊h∫◊.∂ÿ^ï´-„M4°ˇ6Ôè ◊¨4707504e4191f2026a5bb428bc`.



## 2026-12-21 ‚Äî 60 FPS mobile target and loading-screen credit spacing

- Raised the mobile frame-rate target from 45 FPS to 60 FPS so capable phones can use a higher refresh rate.
- Kept adaptive fallback levels at 48, 36, 30 and 24 FPS when sustained render or frame workload is too high; the governor lowers render resolution under pressure and restores it gradually after performance headroom returns.
- Reworked the ‚ÄúMADE WITH LOVE BY ELIZZY‚Äù loading credit into a centered, compact pill with a reserved bottom position, constrained width and short-landscape spacing to prevent it colliding with the loading brand, progress bar or status text.
- Device refresh-rate limits, heat and GPU capability still determine the actual FPS; 60 FPS is a target, not a guarantee. Physical Android testing remains required.

## 2026-12-21 ‚Äî 30-player battle modes

- Set Lone Operative, Team Clash, and Frontier Royale to spawn 29 AI opponents alongside the local player, for a 30-player battle.
- Kept the private duel playlist's existing bot count unchanged so 1v1 friend matches retain their separate format.
- Mobile and desktop use the same 30-player target for the three main battle playlists; actual performance still needs testing on Android.
- Source commit: 75cdc4b09f2fafa25cf7950a8e0172b74a04f019.

## 2026-12-21 ‚Äî Team mode selection, Aim Kill tracking and mobile AI optimisation
- Updated accepted friend-party lobbies so the host's START button first opens the mode selector, then START MATCH broadcasts the selected mode to the whole team room.
- Added all three mode choices to the party selector: Lone Operative, Team Clash and Frontier Royale.
- Strengthened Aim Kill target acquisition with a wider acquisition cone and range, a head-level target point, and retained line-of-sight checks against world blockers and deployed gloo walls.
- Reduced Aim Kill visibility-raycast frequency by reacquiring on alternate frames.
- Changed bot target distance comparisons to squared distances to avoid repeated square-root calculations during AI target selection.
- Build and live multiplayer/device validation are recorded separately after testing.


## 2026-12-21 ‚Äî Screenshot-inspired mobile graphics and frame pacing

- Tuned the mobile rendering presets toward a clearer, softer daylight palette while keeping mobile shadow maps disabled to avoid a large GPU cost.
- Raised the minimum mobile render scale slightly and changed capable touch devices from the very-low preset to balanced, with a conservative mobile pixel-ratio cap.
- Matched the battlefield sky/fog to a lighter blue-grey daylight tone similar to the supplied reference screenshot.
- Reduced the low-power bot update interval from 0.60s to 0.28s to make bot movement and combat decisions feel less visibly stalled while retaining reduced CPU load.
- This is a rendering/performance tuning pass, not a claim of guaranteed FPS on every phone; real-device profiling remains necessary.
