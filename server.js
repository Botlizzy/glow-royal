import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { attachLanMultiplayer } from './lan-server.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const port = Number(process.env.SERVER_PORT || process.env.PORT || 3000);
const host = '0.0.0.0';

if (!process.env.VITE_SUPABASE_URL || !(process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY)) {
  console.warn('[Glow Royale] Supabase environment variables are missing. Online registration and wallet features will not work.');
}

console.log('[Glow Royale] Building production assets...');
await build({ configFile: path.join(root, 'vite.config.js') });
console.log('[Glow Royale] Build complete.');

const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2'
};

const server = createServer(async (req, res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
    if (pathname === '/api/lan-info') {
      const addresses = [...new Set(Object.values(networkInterfaces()).flat().filter(item => item && item.family === 'IPv4' && !item.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(item.address)).map(item => item.address))];
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify({ addresses, port }));
      return;
    }
    if (pathname === '/') pathname = '/index.html';
    const requested = path.resolve(dist, '.' + pathname);
    if (requested !== path.join(dist, 'index.html') && !requested.startsWith(dist + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let target = requested;
    try {
      if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
    } catch {
      target = path.join(dist, 'index.html');
    }
    const body = await readFile(target);
    res.writeHead(200, {
      'Content-Type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': path.basename(target) === 'index.html' ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    res.end(body);
  } catch (error) {
    console.error('[Glow Royale] Request failed:', error);
    res.writeHead(500).end('Internal server error');
  }
});

attachLanMultiplayer(server);
server.listen(port, host, () => console.log(`[Glow Royale] Online on ${host}:${port} (LAN multiplayer at /ws)`));
