// Simple, varied fighting with no learning. The enemy falls back on this
// whenever it has no confident prediction. It picks a short plan by distance,
// follows it for a moment, then picks again.

import { BASELINE, DISTANCE } from '../config/balance.js';
import { NO_COMMAND } from '../game/fighter.js';

const CANNOT_ACT = new Set(['punch', 'airPunch', 'land', 'hit', 'blockStun', 'guardBroken', 'ko', 'win']);

export function distanceBand(distance) {
  if (distance <= DISTANCE.near) return 'near';
  return distance <= DISTANCE.mid ? 'mid' : 'far';
}

// `random` returns 0 to 1. Passing it in lets tests replay the same fight.
export function createBaseline(random) {
  let plan = null;
  let stepsLeft = 0;
  let isFirstStep = false;
  let hasJustBlocked = false;
  let consideredOpening = null; // so each opening gets one roll of the dice

  function begin(name) {
    const [shortest, longest] = BASELINE.steps[name];
    plan = name;
    stepsLeft = shortest + Math.floor(random() * (longest - shortest + 1));
    isFirstStep = true;
  }

  function takeOpening(seen) {
    const opening = hasJustBlocked ? 'blocked' : findOpening(seen);
    hasJustBlocked = false;
    if (opening === consideredOpening) return;
    consideredOpening = opening;
    const chance = opening === 'guarding' ? BASELINE.openGuardChance : BASELINE.punishChance;
    if (opening && random() < chance) begin('strike');
  }

  function followPlan(self, band, toPlayer) {
    const first = isFirstStep;
    isFirstStep = false;
    stepsLeft -= 1;

    switch (plan) {
      case 'advance':
        return { ...NO_COMMAND, move: toPlayer };
      case 'backOff':
        return { ...NO_COMMAND, move: -toPlayer };
      case 'guard':
        return { ...NO_COMMAND, block: true };
      case 'strike': // step in until the punch will reach
        return band === 'near' ? { ...NO_COMMAND, punch: true } : { ...NO_COMMAND, move: toPlayer };
      case 'leap': {
        const comingDown = !first && stepsLeft < 26;
        const punch = comingDown && band !== 'far' && random() < BASELINE.airPunchChance;
        return { ...NO_COMMAND, move: toPlayer, jump: first, punch: self.height > 0 && punch };
      }
      default:
        return NO_COMMAND;
    }
  }

  return {
    // self: the enemy's own visible state. seen: the player's, delayed.
    decide(self, seen) {
      if (CANNOT_ACT.has(self.state)) {
        if (self.state === 'blockStun') hasJustBlocked = true;
        stepsLeft = 0;
        return NO_COMMAND;
      }
      const toPlayer = seen.x < self.x ? -1 : 1;
      const band = distanceBand(Math.abs(seen.x - self.x));

      if (self.height === 0) takeOpening(seen);
      const arrived = plan === 'advance' && band === 'near';
      if (stepsLeft <= 0 || arrived) begin(pickWeighted(BASELINE.weights[band], random));
      return followPlan(self, band, toPlayer);
    },
    reset() {
      plan = null;
      stepsLeft = 0;
      hasJustBlocked = false;
      consideredOpening = null;
    },
  };
}

function findOpening(seen) {
  if (seen.state === 'punch' && seen.stage !== 'windup') return 'missed';
  if (seen.state === 'guardBroken' || seen.state === 'land') return seen.state;
  return seen.state === 'block' ? 'guarding' : null;
}

function pickWeighted(weights, random) {
  const entries = Object.entries(weights);
  let ticket = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [name, weight] of entries) {
    ticket -= weight;
    if (ticket < 0) return name;
  }
  return entries[entries.length - 1][0];
}
