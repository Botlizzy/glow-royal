export const LAN_MAX_PLAYERS = 8;

export function sanitizeRoomCode(value) {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function playersFromPresence(state) {
  return Object.values(state || {})
    .flatMap(entries => Array.isArray(entries) ? entries : [])
    .filter(entry => entry && typeof entry.id === 'string')
    .map(entry => ({
      id: entry.id,
      name: String(entry.name || 'Runner').slice(0, 16),
      gender: entry.gender === 'male' ? 'male' : 'female',
      host: entry.host === true,
      joinedAt: Number.isFinite(entry.joinedAt) ? entry.joinedAt : 0,
      alive: entry.alive !== false,
      health: Number.isFinite(entry.health) ? Math.max(0, Math.min(200, entry.health)) : 200,
      shield: Number.isFinite(entry.shield) ? Math.max(0, Math.min(100, entry.shield)) : 0,
      status: entry.status === 'playing' ? 'playing' : 'waiting',
    }))
    .sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
}

export function chooseRoomHost(players) {
  const online = players.filter(player => player?.id);
  const declaredHost = online.filter(player => player.host).sort((a, b) => a.joinedAt - b.joinedAt)[0];
  return declaredHost?.id || online.sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id))[0]?.id || null;
}

export function findHitscanTarget(origin, direction, candidates, shooterId, maxDistance = 60, radius = 0.72) {
  const length = Math.hypot(direction?.x, direction?.y, direction?.z);
  if (!origin || !direction || ![origin.x, origin.y, origin.z, direction.x, direction.y, direction.z].every(Number.isFinite) || length < 0.9 || length > 1.1) return null;
  const d = { x: direction.x / length, y: direction.y / length, z: direction.z / length };
  let targetId = null;
  let nearest = maxDistance;
  for (const candidate of candidates) {
    if (!candidate?.id || candidate.id === shooterId || candidate.alive === false) continue;
    const vx = candidate.x - origin.x;
    const vy = candidate.y + 0.95 - origin.y;
    const vz = candidate.z - origin.z;
    const along = vx * d.x + vy * d.y + vz * d.z;
    if (along < 0 || along > nearest) continue;
    const px = vx - along * d.x, py = vy - along * d.y, pz = vz - along * d.z;
    if (px * px + py * py + pz * pz <= radius * radius) {
      targetId = candidate.id;
      nearest = along;
    }
  }
  return targetId;
}
