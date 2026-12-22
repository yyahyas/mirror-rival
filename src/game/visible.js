// What anyone watching the screen can see of a fighter. This is the only view of
// the player that the enemy's mind is ever given: no key presses, no buffers.

import { punchStage } from './fighter.js';

export function visibleState(fighter) {
  return Object.freeze({
    x: fighter.x,
    height: fighter.height,
    state: fighter.state,
    stage: punchStage(fighter),
    health: fighter.health,
    guard: fighter.guard,
  });
}
