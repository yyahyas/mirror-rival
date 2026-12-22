// Plays one full match without graphics and keeps the score.

import { createMatch, stepMatch } from '../src/game/match.js';
import { visibleState } from '../src/game/visible.js';
import { createBaseline } from '../src/mind/baseline.js';
import { createEnemy } from '../src/mind/enemy.js';
import { createVision } from '../src/mind/vision.js';
import { seededRandom } from './helpers.js';

// The same enemy without its learning, for comparison.
export function enemyWithoutLearning(random) {
  const vision = createVision();
  const baseline = createBaseline(random);
  return {
    decide: (self, player) => baseline.decide(self, vision.look(player)),
    startRound() {},
    takeNews: () => [],
  };
}

export function playMatch(makePlayer, seed, makeEnemy = createEnemy) {
  // Separate random sources, so neither side can influence the other's luck.
  const player = makePlayer(seededRandom(seed * 2));
  const enemy = makeEnemy(seededRandom(seed * 2 + 1));
  const match = createMatch();
  enemy.startRound(1);

  const guesses = []; // { round, guess, actual, correct, actedOn }
  let fightSteps = 0;
  while (match.phase !== 'over') {
    let commands = [undefined, undefined];
    if (match.phase === 'fight') {
      const [left, right] = match.fighters.map(visibleState);
      commands = [player(left, right), enemy.decide(right, left)];
      for (const result of enemy.takeNews()) guesses.push({ round: match.round, ...result });
      fightSteps += 1;
    }
    for (const event of stepMatch(match, commands)) if (event.type === 'roundStart') enemy.startRound(event.round);
  }
  return { playerWon: match.wins[0] > match.wins[1], rounds: match.results.length, fightSteps, guesses };
}
