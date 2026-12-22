// Pretend players for testing the predictor on its own. Each is a function that
// returns the next move, given the current distance band.

import { MOVES } from '../src/mind/moves.js';

const anyMove = (random) => MOVES[Math.floor(random() * MOVES.length)];

export const fixedPattern = (pattern) => () => {
  let turn = 0;
  return () => pattern[turn++ % pattern.length];
};

export const fullyRandom = (random) => () => anyMove(random);

// Follows `habit` most of the time and does something random otherwise.
export const mostlyHabit = (share, habit) => (random) => {
  let previous = [null, null];
  return (band) => {
    const move = random() < share ? habit(previous[1], previous[0], band) : anyMove(random);
    previous = [previous[1], move];
    return move;
  };
};

// Depends on the last two moves and the distance, like a player with real habits.
export const detailedHabit = (last, beforeLast, band) => {
  if (last === 'APPROACH') return beforeLast === 'PUNCH' ? 'BLOCK' : 'PUNCH';
  if (last === 'PUNCH') return beforeLast === 'APPROACH' ? 'RETREAT' : 'APPROACH';
  if (last === 'RETREAT') return band === 'far' ? 'APPROACH' : 'JUMP';
  return 'PUNCH';
};

// Depends on the last move only.
export const simpleHabit = (last) => ({ APPROACH: 'PUNCH', RETREAT: 'APPROACH', PUNCH: 'RETREAT' })[last] ?? 'PUNCH';
