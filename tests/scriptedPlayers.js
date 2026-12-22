// Pretend players for full matches. Each one is made with a random number
// source and answers (self, rival) pictures with a command, like a person
// pressing buttons.

import { DISTANCE } from '../src/config/balance.js';
import { NO_COMMAND } from '../src/game/fighter.js';
import { createBaseline } from '../src/mind/baseline.js';
import { createVision } from '../src/mind/vision.js';

const FREE = new Set(['idle', 'walk', 'block']);
const command = (parts) => ({ ...NO_COMMAND, ...parts });

// Runs at the enemy hammering punch about six times a second, with a few jumps.
export function buttonMasher(random) {
  return () => command({ move: 1, punch: random() < 0.1, jump: random() < 0.01 });
}

// The fighting style of a reasonable person. It is fixed here, apart from the
// enemy's own settings, so tuning the enemy never moves the yardstick.
const PERSON = {
  weights: {
    far: { advance: 76, wait: 12, leap: 12 },
    mid: { strike: 26, advance: 18, leap: 10, backOff: 14, wait: 18, guard: 14 },
    near: { strike: 42, guard: 26, backOff: 20, leap: 4, wait: 8 },
  },
  steps: { advance: [12, 30], backOff: [12, 26], wait: [8, 22], guard: [18, 40], strike: [40, 40], leap: [44, 50] },
  punishChance: 0.5,
  openGuardChance: 0.5,
  airPunchChance: 0.7,
};

// Fights sensibly without thinking about being predicted. Like most people, it
// usually walks in and then punches.
export function ordinaryPlayer(random) {
  return thoughtfulPlayer(createBaseline(random, PERSON));
}

// Fights just as sensibly, but walks in first and then gives every option the
// same chance, so there is no favourite to learn.
export function variedPlayer(random) {
  const weights = {
    far: PERSON.weights.far,
    mid: { advance: 3, guard: 1, backOff: 1, leap: 1 },
    near: { strike: 1, guard: 1, backOff: 1, leap: 1 },
  };
  return thoughtfulPlayer(createBaseline(random, { ...PERSON, weights }));
}

function thoughtfulPlayer(baseline) {
  const vision = createVision();
  return (self, rival) => baseline.decide(self, vision.look(rival));
}

// Fights sensibly but always in the same order.
export function creatureOfHabit() {
  return routine(['APPROACH', 'PUNCH', 'RETREAT', 'BLOCK', 'APPROACH', 'PUNCH', 'JUMP', 'PUNCH']);
}

// Picks any of the five moves at random, whatever the situation.
export function randomPlayer(random) {
  const all = ['APPROACH', 'RETREAT', 'JUMP', 'PUNCH', 'BLOCK'];
  return routine({ at: () => all[Math.floor(random() * all.length)] });
}

function routine(moves) {
  let turn = -1;
  let current = null;
  let steps = 0;
  const vision = createVision(); // sees as late as a person does

  function isFinished(self, distance) {
    if (current === null) return true;
    if (current === 'APPROACH') return distance <= DISTANCE.near || steps > 60;
    if (current === 'RETREAT') return steps > 22;
    if (current === 'BLOCK') return steps > 30;
    return steps > 1 && FREE.has(self.state); // a punch or jump ends when free again
  }

  return (self, rival) => {
    const distance = Math.abs(vision.look(rival).x - self.x);
    if (self.state === 'hit' || self.state === 'guardBroken') return NO_COMMAND;
    const canPunchInAir = self.state === 'jump' && moves.at((turn + 1) % (moves.length ?? Infinity)) === 'PUNCH' && self.riseSpeed < -9;
    if (isFinished(self, distance) || canPunchInAir) {
      turn = (turn + 1) % (moves.length ?? Infinity);
      current = moves.at(turn);
      steps = 0;
    }
    steps += 1;
    if (current === 'APPROACH') return command({ move: 1 });
    if (current === 'RETREAT') return command({ move: -1 });
    if (current === 'BLOCK') return command({ block: true });
    if (current === 'JUMP') return command({ move: 1, jump: steps === 1 });
    return command({ punch: steps === 1 });
  };
}
