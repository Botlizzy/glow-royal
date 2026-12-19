# Glow Royale on Pterodactyl

## Create the server

- Egg: **Generic Node.js**
- Docker image: **Node.js 22**
- Git Repo Address: `https://github.com/Botlizzy/glow-royal`
- Install Branch: `main`
- User Uploaded Files: `0`
- Auto Update: `1`
- Main File: `server.js`
- Allocate a port to this server in the panel.

The Generic Node.js egg clones the repository during installation. Set Auto Update to 1 so the egg pulls the latest GitHub changes when the server starts. The app builds the Vite production bundle and serves it on Pterodactyl's assigned `SERVER_PORT` (or `PORT`, with 3000 as fallback).

If your panel lets you edit the server Startup command, use this command to ensure the Git pull happens before every launch:

```bash
bash -lc 'if [ -d .git ] && [ "{{AUTO_UPDATE}}" = "1" ]; then git pull --ff-only; fi; npm install; node server.js'
```

If the panel does not let server owners change the Startup command, ask the panel administrator to enable the Generic Node.js egg's Auto Update option and use `server.js` as the Main File. The egg's stock startup template can vary between panel versions.

## Supabase environment variables

Add these in the server's Startup / environment variables area before starting:

- `VITE_SUPABASE_URL` = your Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key

You can use `VITE_SUPABASE_ANON_KEY` instead of the publishable-key variable if your project uses the legacy anon key.

These are public browser-side Supabase settings. Never put a Supabase service-role key, GitHub token, or admin password in a `VITE_` variable or in this repository. Vite embeds `VITE_` values into the browser bundle.

## Updating

Push changes to the repository's `main` branch, then restart the Pterodactyl server. Auto Update pulls the new commit on startup, installs dependencies, rebuilds the app, and serves it.

This is update-on-restart, not instant push-to-deploy. Instant updates require the panel owner to configure a GitHub webhook or an external deployment runner.

## Network and troubleshooting

Pterodactyl must allocate and expose the server port. For a custom domain with HTTPS, the panel/server administrator may need to configure a reverse proxy. If the page is blank, inspect the server console for build errors and the browser console for client-side errors; changing hosts alone does not fix game-code errors.
