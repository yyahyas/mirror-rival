// The five answers, one for each predicted move. Each has a part the enemy does
// blindly because it trusts its guess (`commit`), and a part it only does if the
// expected move really came (`follow`).
//
// `situation` holds: self, seen (the player, 0.25 s late), playerX (where the player
// should be by now), distance and toPlayer (from that), and stepsUntilExpected (negative once the
// moment has passed).

import { AIR_PUNCH, BODY, COUNTER, DISTANCE, ENEMY_SIGHT_DELAY, GUARD, MOVE, PUNCH } from '../config/balance.js';
import { NO_COMMAND } from '../game/fighter.js';
import { clampToArena } from './distance.js';

const walk = (move) => ({ ...NO_COMMAND, move });
const PUNCH_NOW = { ...NO_COMMAND, punch: true };
const BLOCK_NOW = { ...NO_COMMAND, block: true };

const LOW_GUARD_MARGIN = GUARD.holdDrain * COUNTER.windowSteps; // holding a block also costs guard
const AIR_PUNCH_DANGER = BODY.width + AIR_PUNCH.reach + 6; // a little margin, to be safe

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

const stepInAndPunch = ({ distance, toPlayer }) => (distance <= DISTANCE.near ? PUNCH_NOW : walk(toPlayer));

export const COUNTERS = {
  // Block, then punish the recovery. If one more block would break its guard, step
  // out of reach instead and punish the miss.
  PUNCH: {
    commit: ({ self, toPlayer }) => (self.guard > GUARD.punchCost + LOW_GUARD_MARGIN ? BLOCK_NOW : walk(-toPlayer)),
    hasCome: ({ self, seen }) => self.state === 'blockStun' || (seen.state === 'punch' && seen.stage !== 'windup'),
    follow: stepInAndPunch,
  },

  // Step in and punch to break the guard.
  BLOCK: {
    commit: stepInAndPunch,
    hasCome: () => false,
  },

  // Step back, then hit the landing.
  JUMP: {
    commit: ({ distance, toPlayer }) => (distance < COUNTER.stepBackTo ? walk(-toPlayer) : NO_COMMAND),
    hasCome: ({ seen }) => seen.height > 0,
    follow: hitTheLanding,
  },

  // Punch as the player enters range, trusting them to be on the way.
  APPROACH: {
    commit: ({ distance, seen, toPlayer, stepsUntilExpected }) => {
      const isComing = seen.walkDirection === -toPlayer;
      const hasTimeToSee = distance - (ENEMY_SIGHT_DELAY + PUNCH.windup) * MOVE.walkSpeed > DISTANCE.near;
      if (hasTimeToSee && !isComing) return NO_COMMAND;
      const stepsWalking = isComing ? PUNCH.windup : Math.max(0, PUNCH.windup - stepsUntilExpected);
      return distance - stepsWalking * MOVE.walkSpeed <= DISTANCE.near ? PUNCH_NOW : NO_COMMAND;
    },
    hasCome: () => false,
  },

  // Advance and push toward the wall, hitting anyone still in reach.
  RETREAT: {
    commit: ({ self, seen, playerX, distance, toPlayer, stepsUntilExpected }) => {
      // Trust that they are already leaving, even before it can be seen.
      const unseenSteps = seen.walkDirection === toPlayer ? 0 : clamp(-stepsUntilExpected, 0, ENEMY_SIGHT_DELAY);
      const expectedX = clampToArena(playerX + toPlayer * unseenSteps * MOVE.walkSpeed);
      return stepInAndPunch({ distance: Math.max(distance, Math.abs(expectedX - self.x)), toPlayer });
    },
    hasCome: () => false,
  },
};

// A jump's path is fixed at take-off, so where and when it lands can be worked out
// from the picture, just as a person would judge it.
function hitTheLanding({ self, seen, toPlayer }) {
  const fallTime = (seen.riseSpeed + Math.sqrt(seen.riseSpeed ** 2 + 2 * MOVE.gravity * seen.height)) / MOVE.gravity;
  const landsIn = fallTime - ENEMY_SIGHT_DELAY;
  const landingDistance = Math.abs(self.x - clampToArena(seen.x + seen.driftSpeed * fallTime));

  if (landsIn > 0 && landingDistance <= AIR_PUNCH_DANGER) {
    const canStillGetAway = landsIn * MOVE.walkSpeed > AIR_PUNCH_DANGER - landingDistance;
    return canStillGetAway ? walk(-toPlayer) : BLOCK_NOW; // no room left, so block instead
  }
  // Time the punch to arrive just as the player touches down.
  if (landsIn <= PUNCH.windup - 1 && landingDistance <= DISTANCE.near + 4) return PUNCH_NOW;
  return landsIn <= 0 ? walk(toPlayer) : NO_COMMAND;
}
