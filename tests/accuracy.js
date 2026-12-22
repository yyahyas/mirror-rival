// Feeds a scripted player to the predictor, round by round, exactly as in a match.

import { LEARNING } from '../src/config/balance.js';
import { createPredictor } from '../src/mind/predictor.js';
import { seededRandom } from './helpers.js';

const MOVES_PER_ROUND = 28;
const BANDS = ['near', 'mid', 'far'];

// Share of correct guesses in rounds 1, 2 and 3, averaged over many matches.
export function accuracyByRound(makePlayer, matches = 400) {
  const correct = [0, 0, 0];
  for (let seed = 1; seed <= matches; seed += 1) {
    const nextMove = makePlayer(seededRandom(seed));
    const predictor = createPredictor();
    let band = 2;
    LEARNING.rounds.forEach((settings, round) => {
      predictor.startRound();
      for (let i = 0; i < MOVES_PER_ROUND; i += 1) {
        const guess = predictor.predict(settings);
        const move = nextMove(BANDS[band]);
        if (guess.move === move) correct[round] += 1;
        if (move === 'APPROACH') band = Math.max(0, band - 1);
        if (move === 'RETREAT') band = Math.min(2, band + 1);
        predictor.learn({ move, band: BANDS[band] });
      }
    });
  }
  return correct.map((count) => count / (matches * MOVES_PER_ROUND));
}
