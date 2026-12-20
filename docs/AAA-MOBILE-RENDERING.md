# Glow Royale — AAA Mobile Rendering & Art Direction Plan

## Engine decision
Glow Royale is currently a Vite + Three.js 0.160 browser game. Keep this renderer to preserve the existing offline/PWA and WebRTC/LAN multiplayer paths. This is a Three.js rendering plan, not a Unity URP project. Do not claim Unity Shader Graph, ASTC packaging, baked light probes or hardware cascaded shadows exist in the web build.

## Current implementation in this branch
- Added `src/rendering/mobile-renderer.js`: shared renderer profiles, ACES/sRGB configuration, PBR material factories for weapon/cloth/armour/foliage, animated Fresnel glow-wall shader, and scene tuning helper.
- Main match and lobby renderers now use the shared mobile profile selection.
- `window.GlowRendering.setQuality('low'|'medium'|'high'|'ultra')` switches renderer pixel ratio and shadow-map policy at runtime.
- Existing articulated procedural player/bot rig is still shared. Existing procedurally generated material maps remain runtime canvas textures.
- This does not yet add photogrammetry assets, skinned GLB characters, full PBR texture packs, cascaded shadows, SSAO, bloom, motion blur, a LUT pipeline, GPU-instanced grass, or a complete weapon animation suite. Those need additional asset and rendering passes.

## Rendering pipeline
1. Geometry/material authoring: glTF 2.0 assets, PBR metallic-roughness, tangent-space normal maps, AO, emissive, mipmaps.
2. Scene: linear-light material inputs; sRGB colour textures; ACES filmic output transform.
3. Lighting: hemisphere/ambient fill + one directional sun; selective shadow casting; local emissive accents.
4. Atmosphere: exponential fog with distance haze; depth-aware sky and cloud layers as a later pass.
5. Effects: additive/emissive glow walls, surface-specific impacts, particles and decals.
6. UI: DOM/CSS tactical HUD rendered independently of the 3D world for readability and low GPU cost.

### Material recipes
| Surface | Metallic | Roughness | Required maps |
|---|---:|---:|---|
| Blued/anodized weapon metal | 0.75–1.0 | 0.22–0.42 | BaseColor, Normal, ORM, optional clearcoat |
| Worn steel | 0.85–1.0 | 0.3–0.62 | BaseColor, Normal, Roughness, AO |
| Polymer furniture | 0.0–0.12 | 0.55–0.82 | BaseColor, Normal, Roughness |
| Rubber grip | 0.0 | 0.78–0.96 | BaseColor, Normal, Roughness |
| Tactical fabric | 0.0–0.04 | 0.78–0.98 | BaseColor, Normal, AO, optional height |
| Painted concrete | 0.0–0.08 | 0.72–0.96 | BaseColor, Normal, Roughness, AO |
| Wet ground | 0.0–0.15 | 0.18–0.48 | BaseColor, Normal, Roughness, AO |

ORM means occlusion (R), roughness (G), metallic (B). Use physically plausible values; do not make every surface shiny. Wear masks should drive roughness and exposed-metal blending, not just a colour overlay.

## Shader and asset modules
- Weapons: glTF mesh per receiver/barrel/stock/magazine/optic/suppressor; attachment sockets; ORM + normal maps; separate emissive skin layer. Use animation clips or procedural recoil/reload tracks.
- Operators: skinned GLB, 2K base/normal/ORM for hero lobby model, 1K for gameplay LODs; skin roughness/normal detail; layered cloth, leather, nylon and metal parts. Hair cards or groom cards; eyes with cornea highlights. Use a proper animation skeleton and shared retargeted locomotion/combat clips.
- Foliage: two-sided leaf cards with alpha test and back-light tint; wind vertex displacement; instanced batches; three LODs plus billboard impostors.
- Terrain: splat blend of grass/dirt/rock/sand; macro noise and slope masks; tiled detail normals; separate wetness channel. Keep blend shader to 4 layers on mobile.
- Glow wall: existing Fresnel shader is a first pass; add depth fade, animated noise, rim pulse and particle shimmer. Keep transparency overdraw limited.
- Water: shallow/deep colour gradient, normal scrolling, Fresnel reflection approximation, foam near shore; avoid expensive screen-space refraction on low devices.

## Lighting and post processing
- Sun: one directional key, cascaded shadow maps are not available in the current stock Three.js WebGLRenderer; use one tightly fitted shadow camera/map and update its bounds around the active camera.
- Fill: hemisphere light or low-intensity ambient. Add local lights only near hero/lobby set pieces.
- Shadows: contact-like grounding via small blob/contact decals on low; directional map on medium/high; do not enable every mesh as a shadow caster.
- Filmic: ACES + sRGB output already configured in the renderer module.
- Bloom/SSAO: not yet integrated. Add selectively through EffectComposer only after GPU profiling; disable on low and use low-resolution passes on medium.
- Motion blur/chromatic aberration: avoid as default mobile effects; reserve very subtle options for high/ultra after user testing.
- Volumetric shafts: use low-cost billboard/light-shaft meshes or depth-faded cones, not full volumetric ray marching on phones.

## Lobby scene
- Hero operator on a turntable, full-body framing, idle breathing/weight shift and slow auto-rotation.
- Three-point lighting: warm key, cool rim, soft fill; shadow-catching stage and reflective floor approximation.
- Military hangar, containers, guard tower, supply props and distant aircraft silhouette as set dressing.
- Menu UI stays in HTML/CSS with dark tactical glass panels, clear touch targets and animated transitions.
- Replace procedural operator with licensed, skinned, PBR GLB assets when available; do not use unlicensed game rips.

## Battle environment and LOD plan
| Asset class | LOD0 | LOD1 | LOD2 | Cull/instance |
|---|---|---|---|---|
| Player/bot | 18–35k tris | 8–14k | 2–4k | distance cull bots |
| Weapon | 8–18k | 3–6k | 800–2k | hide tiny parts |
| Building | 8–25k | 3–9k | 500–2k | occlusion/distance |
| Tree | 3–8k | 1–3k | billboard | instance by species |
| Grass clump | 100–500 | 2-card | single card | GPU instancing |
| Rock | 1–5k | 300–900 | 80–250 | distance cull |

Target 150k–250k visible triangles on high is a budget guideline, not a hard cap. Use spatial chunks, frustum culling, instanced repeated props and merged static geometry. Browser WebGL does not expose a universal ASTC runtime compression path; ship KTX2/Basis Universal textures and let the supported transcoder select a GPU format.

## Combat VFX
- Muzzle flash: short-lived mesh/particle burst; weapon-specific shape.
- Casing: pooled low-poly mesh with short ballistic arc; disable at low.
- Smoke: pooled soft sprites; low particle count and short lifetime.
- Tracers: thin additive streaks, limited active count.
- Impacts: decals/sparks for metal, splinters for wood, dust for dirt, splash for water.
- Grenades: deterministic LAN-synchronised projectile arc, bounce and fuse; replicate authoritative detonation time.
- Footsteps: pooled dust/mud particles by surface; cap emitters per player.
- Hit reactions: animation state transitions; ragdoll only if physics budget permits, otherwise authored knockdown clip.

## HUD specification
- Top: compass heading, zone phase/timer, alive count, kill feed.
- Bottom centre: weapon slots, ammo and reload state.
- Bottom left: movement joystick, health and shield.
- Bottom right: fire, aim, jump, crouch/prone, sprint, grenade, medkit and wall.
- Minimap: translucent top-right panel, player arrow, squad pips, zone and pings.
- Damage direction: short-lived edge wedge with source direction.
- UI remains CSS/DOM; avoid placing text in the 3D canvas. Preserve touch-safe spacing and current controls.

## Quality presets
| Setting | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Render scale cap | 0.75 | 0.90 | 1.00 | 1.25 |
| Shadow map | Off | 768 | 1024 | 1536 |
| Foliage density target | 35% | 60% | 100% | 135% |
| Texture target | 512–1K | 1K | 1K–2K | 2K hero |
| Post FX | Off | Off | Selective | Selective |
| View distance target | 95 | 130 | 180 | 220 |
| FPS goal | 30–45 | 45–60 | 60 | 60 if thermals allow |

Current code implements renderer pixel-ratio profiles and shadow enablement; foliage density, texture streaming, adaptive resolution and post-processing values are documented targets, not yet wired controls. The default selector uses coarse-pointer, memory and core-count hints; expose a settings UI in a later pass.

## Offline and LAN rules
- All runtime textures, models, shaders and sounds must be bundled locally; no mandatory CDN or remote asset dependency.
- Cache versioned assets with the existing PWA/service-worker strategy.
- Keep LAN gameplay state independent of rendering quality; never put frame-dependent simulation into visual shader time.
- Synchronise authoritative gameplay events (shots, grenade detonation, damage, pickups) over the existing LAN transport. Cosmetic particles and camera effects may be client-local.
- Test on two physical Android devices and a low-memory phone; desktop emulation is insufficient.

## Mobile optimization checklist
- [ ] Profile GPU and CPU separately on low-, mid- and high-tier Android devices.
- [ ] Maintain 45 FPS fallback on low and 60 FPS target on mid-tier; thermal-test for 15+ minutes.
- [ ] Use glTF mesh LODs and KTX2/Basis textures with mipmaps.
- [ ] Atlas small props and UI icons; avoid excessive material switches.
- [ ] Instance grass, trees, rocks and repeated props.
- [ ] Limit real-time shadow casters and shadow-camera coverage.
- [ ] Pool bullets, casings, impacts, particles and decals.
- [ ] Cap transparent overdraw and particle count.
- [ ] Use adaptive render scale based on sustained frame time, not one-frame spikes.
- [ ] Verify PWA cold start and offline launch with airplane mode enabled.
- [ ] Verify LAN join, movement, firing and grenade replication with mixed quality presets.
- [ ] Confirm quality changes never alter hitboxes, projectile simulation or network timing.

## Acceptance gates
1. Build and automated tests pass.
2. Low preset runs without shader errors and maintains playable frame pacing on target Android.
3. Medium preset achieves 45+ FPS on representative mid-tier devices after thermal soak.
4. High preset targets 60 FPS without overheating or memory spikes.
5. Offline launch and LAN match work with network access disabled.
6. Visual asset review confirms real rigged character, weapon, foliage and building assets before describing the game as photorealistic or PUBG/Free Fire MAX-equivalent.
