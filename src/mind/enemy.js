// The enemy's mind: watch, record, check the last guess, learn, seal a new guess,
// and maybe act on it. It is given pictures of the fight and answers with the same
// kind of command a player's buttons produce.
//
// Two clocks keep it fair. Guesses are sealed the moment a move is clear on
// screen, which is always before the next one can start. But its body only
// acts on what it saw 0.25 s ago, like a person.

import { ENEMY_SIGHT_DELAY, LEARNING } from '../config/balance.js';
import { createBaseline } from './baseline.js';
import { createPredictor } from './predictor.js';
import { createRecorder } from './recorder.js';
import { createRhythm } from './rhythm.js';
import { createGuessBook } from './sealedGuess.js';
import { createStrategist } from './strategist.js';
import { createVision } from './vision.js';

export function createEnemy(random = Math.random) {
  const vision = createVision();
  const recorder = createRecorder();
  const predictor = createPredictor();
  const guesses = createGuessBook();
  const rhythm = createRhythm();
  const strategist = createStrategist(random);
  const baseline = createBaseline(random);

  let step = 0;
  let limits = LEARNING.rounds[0];
  let notYetSeen = []; // results and new guesses the body has not reacted to yet
  let news = []; // checked guesses, for the screen

  function sealNextGuess(basedOnMoveAt, result) {
    const guess = guesses.seal(step, predictor.predict(limits));
    notYetSeen.push({ result, guess, seenAt: basedOnMoveAt + ENEMY_SIGHT_DELAY, expectedAt: step + rhythm.expectedPause() });
  }

  function learnFrom(recorded) {
    const result = guesses.check(recorded);
    news.push({ ...result, actedOn: strategist.isActingOn(result.guess, recorded.startedAt) });
    predictor.learn(recorded);
    rhythm.note(recorded);
    sealNextGuess(recorded.startedAt, result);
  }

  return {
    get guess() {
      return guesses.current;
    },
    get limits() {
      return limits;
    },
    get isCountering() {
      return strategist.isCountering;
    },
    get isHesitating() {
      return strategist.isHesitating;
    },

    startRound(round) {
      limits = LEARNING.rounds[Math.min(round, LEARNING.rounds.length) - 1];
      notYetSeen = [];
      for (const part of [vision, recorder, predictor, rhythm, strategist, baseline]) part.startRound();
      sealNextGuess(step);
    },

    // Both arguments are visible states: its own body, and the player's.
    decide(self, player) {
      step += 1;
      const recorded = recorder.watch(step, player, self.x);
      if (recorded) learnFrom(recorded);

      while (notYetSeen[0]?.seenAt <= step) {
        const { result, guess, expectedAt } = notYetSeen.shift();
        if (result) strategist.seeResult(result);
        strategist.consider(step, guess, expectedAt, limits);
      }

      const seen = vision.look(player);
      return strategist.decide(step, self, seen) ?? baseline.decide(self, seen);
    },

    // Guesses checked since the last call: { guess, actual, correct, actedOn }.
    takeNews() {
      const latest = news;
      news = [];
      return latest;
    },
  };
}
