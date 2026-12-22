// The enemy's eyes: what the player looked like a moment ago, never what the
// player looks like right now. This delay is what makes reacting on sight fair.

import { ENEMY_SIGHT_DELAY } from '../config/balance.js';

export function createVision() {
  let seen = [];
  return {
    // Give it the current picture each step; it returns the delayed one.
    look(picture) {
      seen.push(picture);
      if (seen.length > ENEMY_SIGHT_DELAY + 1) seen.shift();
      return seen[0];
    },
    startRound() {
      seen = [];
    },
  };
}
