import { NO_COMMAND } from '../src/game/fighter.js';
import { createMatch, stepMatch } from '../src/game/match.js';
import { MATCH } from '../src/config/balance.js';

export const press = (parts) => ({ ...NO_COMMAND, ...parts });

// A match already past its intro, with the fighters a chosen distance apart.
export function fightAt(distance) {
  const match = createMatch();
  for (let i = 0; i < MATCH.introSteps; i += 1) stepMatch(match, [NO_COMMAND, NO_COMMAND]);
  match.fighters[0].x = 640 - distance / 2;
  match.fighters[1].x = 640 + distance / 2;
  return match;
}

// Runs steps; `left` and `right` are commands or functions of the step number.
export function run(match, steps, left = NO_COMMAND, right = NO_COMMAND) {
  const events = [];
  for (let i = 0; i < steps; i += 1) {
    const commands = [left, right].map((side) => (typeof side === 'function' ? side(i) : side));
    events.push(...stepMatch(match, commands).map((event) => ({ ...event, step: i })));
  }
  return events;
}

export const once = (parts, at = 0) => (step) => (step === at ? press(parts) : NO_COMMAND);

// Small repeatable random number generator (mulberry32).
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
