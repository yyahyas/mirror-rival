// Keeps the enemy honest. A guess is sealed before the player's next move, cannot
// be changed afterwards, and is checked against what the player then did.

import { LEARNING } from '../config/balance.js';

export function createGuessBook() {
  let sealed = null;
  let recentResults = []; // 1 for right, 0 for wrong

  // The top chance already starts low when there is little data. It is lowered
  // again if the last guesses have been missing: being sure is not being right.
  function confidenceIn(chance) {
    if (recentResults.length < LEARNING.trackRecord.neededBeforeUse) return chance;
    const hitRate = recentResults.reduce((sum, result) => sum + result, 0) / recentResults.length;
    return Math.min(chance, (chance + hitRate) / 2);
  }

  return {
    get current() {
      return sealed;
    },
    seal(step, prediction) {
      sealed = Object.freeze({
        ...prediction,
        chances: Object.freeze({ ...prediction.chances }),
        confidence: confidenceIn(prediction.chance),
        sealedAt: step,
      });
      return sealed;
    },
    check(recorded) {
      const correct = sealed.move === recorded.move;
      recentResults = [...recentResults, Number(correct)].slice(-LEARNING.trackRecord.guesses);
      return Object.freeze({ guess: sealed, actual: recorded.move, startedAt: recorded.startedAt, correct });
    },
  };
}
