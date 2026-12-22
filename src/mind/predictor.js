// Guesses the player's next move by counting what they did before in the same
// situation. It receives finished moves only: nothing here knows about keys,
// touches or what the player is doing right now.

import { LEARNING } from '../config/balance.js';
import { MOVES } from './moves.js';

const LONGEST_PATTERN = 3;

export function createPredictor() {
  const counts = new Map(); // situation -> how often each move followed it
  let recent = []; // the last few moves, newest last

  // Every situation the player is in now, from the most general to the most exact.
  function situations() {
    const list = [{ kind: 'overall', key: 'overall' }];
    const last = recent.at(-1);
    if (last) list.push({ kind: 'distance', key: `at ${last.band} distance` });
    for (let length = 1; length <= recent.length; length += 1) {
      const pattern = recent.slice(-length).map(({ move }) => move);
      list.push({ kind: length, key: `after ${pattern.join(', ')}` });
    }
    return list;
  }

  return {
    // Remember that `move` followed the current situations.
    learn({ move, band }) {
      for (const { key } of situations()) {
        const seen = counts.get(key) ?? Object.fromEntries(MOVES.map((name) => [name, 0]));
        for (const name of MOVES) seen[name] *= LEARNING.fade;
        seen[move] += 1;
        counts.set(key, seen);
      }
      recent = [...recent, { move, band }].slice(-LONGEST_PATTERN);
    },

    // Start with "every move is equally likely", then let each more exact
    // situation pull the answer towards what it has seen. The more often a
    // situation has been seen, the harder it pulls.
    predict({ patternLength, useDistance }) {
      let chances = Object.fromEntries(MOVES.map((name) => [name, 1 / MOVES.length]));
      for (const { kind, key } of situations()) {
        if (kind === 'distance' && !useDistance) continue;
        if (kind > patternLength) continue;
        const seen = counts.get(key);
        if (!seen) continue;

        const total = MOVES.reduce((sum, name) => sum + seen[name], 0);
        const trust = total / (total + LEARNING.halfTrust[kind]);
        chances = Object.fromEntries(
          MOVES.map((name) => [name, trust * (seen[name] / total) + (1 - trust) * chances[name]]),
        );
      }
      const move = MOVES.reduce((best, name) => (chances[name] > chances[best] ? name : best));
      return { move, chance: chances[move], chances };
    },

    // Counts are kept between rounds; only the running pattern starts again.
    startRound() {
      recent = [];
    },
  };
}
