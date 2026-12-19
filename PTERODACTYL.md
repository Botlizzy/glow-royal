# Glow Royale on Pterodactyl

This repository can run on the Generic Node.js egg. It builds the Vite app at server startup and serves the production files on the port assigned by Pterodactyl.

## Server settings

- Egg: **Generic Node.js**
- Docker image: **Node.js 22** (Node.js 20+ is also suitable)
- Git repository: `https://github.com/Botlizzy/glow-royal`
- Branch: `main`
- User Uploaded Files: `0`
- Auto Update: `1`
- Main File: `server.mjs`
- Node packages / Node args: leave blank
- Allocate a port to the server and make sure the egg exposes that allocation.

The Generic Node.js egg clones the repository during installation. With Auto Update set to 1, its startup command pulls the latest Git changes on each server start. The egg installs packages from package.json and runs the Main File. `server.mjs` builds the production bundle and serves it on `SERVER_PORT` (or `PORT`, falling back to 3000).

## Supabase environment variables

Add these in the server's Startup / environment variables area before starting:

- `VITE_SUPABASE_URL` = your Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable key

You can use `VITE_SUPABASE_ANON_KEY` instead of the publishable-key variable if your project still uses the legacy anon key.

These are public browser-side Supabase settings. **Never put a Supabase service-role key, GitHub token, or admin password in a VITE_ variable or in this repository.** The Vite build embeds VITE_ variables into the browser bundle.

## Updating

1. Push code changes to the repository's `main` branch.
2. Stop and start (or restart) the Pterodactyl server.
3. Auto Update pulls the new commit; dependencies install; the production bundle is rebuilt.

This setup updates on server restart, not instantly on every GitHub push. If you need push-triggered updates without restarting, the panel owner must configure a GitHub webhook or an external deployment runner.

## Notes

- Pterodactyl must provide an allocated public port and allow inbound access to it. A domain with HTTPS usually needs a reverse proxy configured by the panel/server administrator.
- A successful Node server start does not guarantee every game feature works. Check the console for JavaScript/build errors and test the page in a browser.
