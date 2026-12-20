import { randomBytes, randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 64;
const MAX_PLAYERS = 8;
const MAX_MESSAGE_RATE = 40;
const roomCodes = new Set();
const rooms = new Map();

function newCode() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const bytes = randomBytes(6);
    const code = [...bytes].map(value => CODE_CHARS[value % CODE_CHARS.length]).join('');
    if (!roomCodes.has(code)) return code;
  }
  throw new Error('Could not allocate a LAN room code.');
}

function cleanName(value) {
  return String(value || 'Runner').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 16) || 'Runner';
}

function playerView(player) {
  return { id: player.id, name: player.name, gender: player.gender, x: player.x, y: player.y, z: player.z, yaw: player.yaw, sequence: player.sequence, health: player.health, alive: player.alive };
}

function send(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

export function attachLanMultiplayer(server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.alive) { socket.terminate(); continue; }
      socket.alive = false;
      socket.ping();
    }
  }, 25000);
  heartbeat.unref();

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname !== '/ws') return socket.destroy();
    const origin = request.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== request.headers.host) {
          socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
          return socket.destroy();
        }
      } catch {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        return socket.destroy();
      }
    }
    wss.handleUpgrade(request, socket, head, client => wss.emit('connection', client, request));
  });

  function roomState(room) {
    return { type: 'room_state', code: room.code, hostId: room.hostId, status: room.status, players: [...room.players.values()].map(playerView) };
  }
  function broadcast(room, message, except = null) {
    const data = JSON.stringify(message);
    for (const player of room.players.values()) {
      if (player.socket !== except && player.socket.readyState === WebSocket.OPEN) player.socket.send(data);
    }
  }
  function announce(room) { broadcast(room, roomState(room)); }
  function detach(socket) {
    const code = socket.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    socket.roomCode = null;
    if (!room) return;
    room.players.delete(socket.playerId);
    if (room.players.size === 0) {
      rooms.delete(code);
      roomCodes.delete(code);
      return;
    }
    if (room.hostId === socket.playerId) room.hostId = room.players.keys().next().value;
    announce(room);
  }

  wss.on('connection', socket => {
    socket.alive = true;
    socket.on('pong', () => { socket.alive = true; });
    socket.messageWindow = Date.now();
    socket.messageCount = 0;
    socket.on('message', raw => {
      const now = Date.now();
      if (now - socket.messageWindow >= 1000) { socket.messageWindow = now; socket.messageCount = 0; }
      if (++socket.messageCount > MAX_MESSAGE_RATE) return socket.close(1008, 'Message rate exceeded');
      let message;
      try { message = JSON.parse(raw.toString()); } catch { return send(socket, { type: 'error', message: 'Invalid message format.' }); }
      if (!message || typeof message.type !== 'string') return send(socket, { type: 'error', message: 'Invalid message.' });

      if (message.type === 'create') {
        if (socket.roomCode) return send(socket, { type: 'error', message: 'Leave your current room first.' });
        if (rooms.size >= MAX_ROOMS) return send(socket, { type: 'error', message: 'LAN room limit reached. Try again later.' });
        const code = newCode(), id = randomUUID();
        roomCodes.add(code);
        const player = { id, name: cleanName(message.name), gender: message.gender === 'male' ? 'male' : 'female', x: 0, y: 0, z: 0, yaw: 0, sequence: 0, health: 100, alive: true, lastShotAt: 0, lastPoseAt: 0, socket };
        const room = { code, hostId: id, status: 'waiting', players: new Map([[id, player]]) };
        rooms.set(code, room); socket.roomCode = code; socket.playerId = id;
        send(socket, { ...roomState(room), selfId: id });
        return;
      }

      if (message.type === 'join') {
        if (socket.roomCode) return send(socket, { type: 'error', message: 'Leave your current room first.' });
        const code = String(message.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
        const room = rooms.get(code);
        if (!room) return send(socket, { type: 'error', message: 'Room not found. Check the 6-character code.' });
        if (room.status !== 'waiting') return send(socket, { type: 'error', message: 'That match has already started.' });
        if (room.players.size >= MAX_PLAYERS) return send(socket, { type: 'error', message: 'That room is full (8 players maximum).' });
        const id = randomUUID(), player = { id, name: cleanName(message.name), gender: message.gender === 'male' ? 'male' : 'female', x: 0, y: 0, z: 0, yaw: 0, sequence: 0, health: 100, alive: true, lastShotAt: 0, lastPoseAt: 0, socket };
        room.players.set(id, player); socket.roomCode = code; socket.playerId = id;
        send(socket, { ...roomState(room), selfId: id });
        announce(room);
        return;
      }

      const room = rooms.get(socket.roomCode);
      const player = room?.players.get(socket.playerId);
      if (!room || !player || player.socket !== socket) return send(socket, { type: 'error', message: 'Join a LAN room first.' });
      if (message.type === 'leave') {
        send(socket, { type: 'left' });
        detach(socket);
        return;
      }
      if (message.type === 'start') {
        if (room.hostId !== player.id) return send(socket, { type: 'error', message: 'Only the room host can start the match.' });
        if (room.players.size < 2) return send(socket, { type: 'error', message: 'At least 2 players must join before starting.' });
        if (room.status !== 'waiting') return;
        room.status = 'playing';
        broadcast(room, { ...roomState(room), type: 'start_match' });
        return;
      }
      if (message.type === 'pose') {
        if (!player.alive) return;
        if (!['x', 'y', 'z', 'yaw'].every(key => Number.isFinite(message[key]))) return;
        if (Math.abs(message.x) > 70 || Math.abs(message.z) > 70 || message.y < -2 || message.y > 60 || Math.abs(message.yaw) > 100) return;
        const sequence = Number.isSafeInteger(message.sequence) ? message.sequence : player.sequence + 1;
        if (sequence <= player.sequence) return;
        const poseAt = Date.now(), elapsed = Math.max(0.05, (poseAt - player.lastPoseAt) / 1000);
        if (player.lastPoseAt && Math.hypot(message.x - player.x, message.z - player.z) > 26 * elapsed + 3) return;
        player.lastPoseAt = poseAt;
        player.sequence = sequence;
        player.x = message.x; player.y = message.y; player.z = message.z; player.yaw = message.yaw;
        broadcast(room, { type: 'pose', id: player.id, x: player.x, y: player.y, z: player.z, yaw: player.yaw, sequence }, socket);
        return;
      }
      if (message.type === 'shot') {
        if (room.status !== 'playing' || !player.alive) return;
        const now = Date.now();
        if (now - player.lastShotAt < 150) return;
        player.lastShotAt = now;
        const o = message.origin, d = message.direction;
        if (!o || !d || ![o.x, o.y, o.z, d.x, d.y, d.z].every(Number.isFinite)) return;
        if (Math.hypot(o.x - player.x, o.y - (player.y + 1.35), o.z - player.z) > 4) return;
        const dirLength = Math.hypot(d.x, d.y, d.z);
        if (dirLength < 0.9 || dirLength > 1.1) return;
        const direction = { x: d.x / dirLength, y: d.y / dirLength, z: d.z / dirLength };
        let target = null, nearest = 60;
        for (const candidate of room.players.values()) {
          if (candidate === player || !candidate.alive) continue;
          const vx = candidate.x - o.x, vy = candidate.y + 0.95 - o.y, vz = candidate.z - o.z;
          const along = vx * direction.x + vy * direction.y + vz * direction.z;
          if (along < 0 || along > nearest) continue;
          const px = vx - along * direction.x, py = vy - along * direction.y, pz = vz - along * direction.z;
          if (px * px + py * py + pz * pz <= 0.72 * 0.72) { target = candidate; nearest = along; }
        }
        if (!target) return;
        target.health = Math.max(0, target.health - 22);
        if (target.health === 0) target.alive = false;
        broadcast(room, { type: 'player_hit', shooterId: player.id, targetId: target.id, health: target.health, alive: target.alive, sequence: now });
      }
    });
    socket.on('close', () => detach(socket));
    socket.on('error', () => detach(socket));
  });

  return { rooms, close: () => { clearInterval(heartbeat); wss.close(); } };
}
