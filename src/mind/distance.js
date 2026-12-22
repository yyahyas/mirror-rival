import { ARENA, DISTANCE, ENEMY_SIGHT_DELAY, MOVE } from '../config/balance.js';

// Near means "in punching range".
export function distanceBand(distance) {
  if (distance <= DISTANCE.near) return 'near';
  return distance <= DISTANCE.mid ? 'mid' : 'far';
}

export function clampToArena(x) {
  return Math.min(ARENA.wallRight, Math.max(ARENA.wallLeft, x));
}

// Where a walking player should be by now, going by the slightly old picture.
export function estimateX(seen) {
  return clampToArena(seen.x + seen.walkDirection * MOVE.walkSpeed * ENEMY_SIGHT_DELAY);
}
