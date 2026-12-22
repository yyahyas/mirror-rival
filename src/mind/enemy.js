// The enemy's mind. It is given pictures of the fight and answers with the same
// kind of command a player's buttons produce.

import { createBaseline } from './baseline.js';
import { createVision } from './vision.js';

export function createEnemy(random = Math.random) {
  const vision = createVision();
  const baseline = createBaseline(random);
  return {
    decide(ownPicture, playerPicture) {
      return baseline.decide(ownPicture, vision.look(playerPicture));
    },
    startRound() {
      vision.forget();
      baseline.reset();
    },
  };
}
