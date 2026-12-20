# Glow Royale — Web Prototype 0.2

Original browser-based third-person arena shooter with local profile, cosmetics vault, prototype modes and missions.

## Run
Node.js 20+:
```bash
npm install
npm run start
```
Build:
```bash
npm run build
```
Deploy `dist/` to Vercel with build command `npm run build` and output directory `dist`.

## Controls
Desktop: WASD/arrows move, mouse aims, hold left-click to fire, R reloads, Q dash, Esc pauses.
Touch: landscape recommended; left joystick moves, FIRE shoots, RELOAD reloads, DASH activates ability.

## Added in 0.2
- A generated Runner-#### profile name, saved locally in that browser.
- Vault with unlockable/equippable prototype outfits.
- Solo, Squad and private 4v4 mode selection UI; private rooms display an 8-digit share code.
- Mission/reward UI with local prototype currency (coins, diamonds, tokens).
- Admin grant form UI.

## Important backend/security boundary
Profiles, currency, vault ownership and mission claims currently use browser localStorage. They are local to one browser/device and can be edited by the user; they are NOT shared accounts or secure game economy. The admin form is intentionally a non-functional UI placeholder. Do not put the requested password (`domain`) or any admin secret in frontend JavaScript: every visitor can inspect downloaded browser code. Before live admin grants, add server-side authentication, rate limiting, audit logs, and a shared database (e.g. Vercel Postgres/Neon). Set `ADMIN_USERNAME=elizzy` and a newly chosen strong `ADMIN_PASSWORD` as server environment variables; rotate away from the example password before deployment.

## Local Wi-Fi multiplayer
Run `npm install` and `npm start` on one computer connected to the Wi-Fi, then open the displayed `http://<LAN-IP>:3000` address on all players' devices. In the lobby, choose **LAN Wi-Fi Match**; one player creates a room and shares the six-character code, others join, then the host starts the match. The Node server listens on `0.0.0.0:3000` by default (`PORT` or `SERVER_PORT` can override it); allow that port through the host firewall if needed. Vercel's static deployment does not run this WebSocket room server.

LAN rooms are in-memory and disappear when the server stops. The prototype supports up to eight players and relays player poses; the server validates movement bounds and performs basic hitscan health updates. This is not a production anti-cheat system: collision/cover and full authoritative movement, persistent matches, internet matchmaking and bot combat are not implemented in LAN mode. The tactical CC0 operator is used as a lobby showcase and static standing/running poses during play; it has no skeletal animation.
