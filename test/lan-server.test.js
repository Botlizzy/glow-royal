import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import WebSocket from 'ws';
import { attachLanMultiplayer } from '../lan-server.js';

async function fixture(t) {
  const server = createServer();
  const service = attachLanMultiplayer(server);
  const clients = [];
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  function connect() {
    const ws = new WebSocket(`ws://127.0.0.1:${address.port}/ws`);
    ws.messages = [];
    ws.on('message', raw => ws.messages.push(JSON.parse(raw.toString())));
    clients.push(ws);
    return new Promise((resolve, reject) => {
      ws.once('open', () => resolve(ws));
      ws.once('error', reject);
    });
  }
  function next(ws, predicate = () => true) {
    const index = ws.messages.findIndex(predicate);
    if (index >= 0) return Promise.resolve(ws.messages.splice(index, 1)[0]);
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { ws.off('message', onMessage); reject(new Error('Timed out waiting for server message')); }, 1500);
      const onMessage = raw => {
        const value = JSON.parse(raw.toString());
        if (!predicate(value)) return;
        clearTimeout(timeout);
        ws.off('message', onMessage);
        resolve(value);
      };
      ws.on('message', onMessage);
    });
  }
  t.after(async () => {
    for (const ws of clients) if (ws.readyState < WebSocket.CLOSING) ws.close();
    await Promise.all(clients.map(ws => new Promise(resolve => ws.once('close', resolve))));
    service.close();
    await new Promise(resolve => server.close(resolve));
  });
  return { connect, next };
}

test('LAN room create/join/start, pose relay, and server-authoritative hit health', async t => {
  const { connect, next } = await fixture(t);
  const host = await connect();
  host.send(JSON.stringify({ type: 'create', name: 'Host' }));
  const created = await next(host, m => m.type === 'room_state' && m.selfId);
  assert.equal(created.players.length, 1);
  assert.equal(created.code.length, 6);

  const guest = await connect();
  guest.send(JSON.stringify({ type: 'join', name: 'Guest', code: created.code }));
  const joined = await next(guest, m => m.type === 'room_state' && m.selfId);
  assert.equal(joined.players.length, 2);
  await next(host, m => m.type === 'room_state' && m.players?.length === 2);

  host.send(JSON.stringify({ type: 'start' }));
  const start = await next(host, m => m.type === 'start_match');
  assert.equal(start.status, 'playing');
  await next(guest, m => m.type === 'start_match');

  guest.send(JSON.stringify({ type: 'pose', sequence: 1, x: 0, y: 0, z: 5, yaw: 0 }));
  const pose = await next(host, m => m.type === 'pose' && m.id === joined.selfId);
  assert.equal(pose.z, 5);

  host.send(JSON.stringify({ type: 'shot', origin: { x: 0, y: 1.35, z: 0 }, direction: { x: 0, y: 0, z: 1 } }));
  const hit = await next(guest, m => m.type === 'player_hit');
  assert.equal(hit.targetId, joined.selfId);
  assert.equal(hit.health, 78);
});

test('LAN room enforces the eight-player limit', async t => {
  const { connect, next } = await fixture(t);
  const host = await connect();
  host.send(JSON.stringify({ type: 'create', name: 'Host' }));
  const created = await next(host, m => m.type === 'room_state' && m.selfId);
  for (let i = 0; i < 7; i++) {
    const player = await connect();
    player.send(JSON.stringify({ type: 'join', code: created.code, name: `P${i}` }));
    const state = await next(player, m => m.type === 'room_state' && m.selfId);
    assert.equal(state.players.length, i + 2);
  }
  const ninth = await connect();
  ninth.send(JSON.stringify({ type: 'join', code: created.code, name: 'Ninth' }));
  const error = await next(ninth, m => m.type === 'error');
  assert.match(error.message, /full/i);
});
