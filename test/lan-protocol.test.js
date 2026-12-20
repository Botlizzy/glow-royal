import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseRoomHost, findHitscanTarget, playersFromPresence, sanitizeRoomCode } from '../src/lan-protocol.js';

test('room codes are uppercase alphanumeric and capped at six characters', () => {
  assert.equal(sanitizeRoomCode('ab-23 cdef'), 'AB23CD');
  assert.equal(sanitizeRoomCode(''), '');
});

test('presence data is flattened and host selection prefers the declared host', () => {
  const players = playersFromPresence({
    alpha: [{ id: 'guest', name: 'Guest', joinedAt: 1 }],
    beta: [{ id: 'host', name: 'Host', host: true, joinedAt: 20 }],
  });
  assert.equal(players.length, 2);
  assert.deepEqual(players.map(player => player.id), ['guest', 'host']);
  assert.equal(chooseRoomHost(players), 'host');
  assert.equal(chooseRoomHost([{ id: 'later', joinedAt: 2 }, { id: 'first', joinedAt: 1 }]), 'first');
});

test('hitscan picks the nearest live target along the ray and rejects invalid vectors', () => {
  const origin = { x: 0, y: 0.95, z: 0 };
  const direction = { x: 0, y: 0, z: 1 };
  const candidates = [
    { id: 'shooter', x: 0, y: 0, z: 0, alive: true },
    { id: 'far', x: 0, y: 0, z: 8, alive: true },
    { id: 'near', x: 0.1, y: 0, z: 4, alive: true },
    { id: 'dead', x: 0, y: 0, z: 2, alive: false },
  ];
  assert.equal(findHitscanTarget(origin, direction, candidates, 'shooter'), 'near');
  assert.equal(findHitscanTarget(origin, { x: 0, y: 0, z: 4 }, candidates, 'shooter'), null);
  assert.equal(findHitscanTarget(origin, direction, candidates, 'shooter', 3), null);
});
