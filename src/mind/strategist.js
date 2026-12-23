// Decides whether to act on a guess, and carries the counter out. Once started, a
// counter runs for its full window whether the guess was right or wrong. After a
// wrong guess the enemy also hesitates, which is the player's chance to attack.

import { COUNTER, ENEMY_SIGHT_DELAY } from '../config/balance.js';
import { NO_COMMAND } from '../game/fighter.js';
import { COUNTERS } from './counters.js';
import { estimateX } from './distance.js';

const CANNOT_ACT = new Set(['punch', 'airPunch', 'jump', 'land', 'hit', 'guardBroken', 'ko', 'win']);

export function createStrategist(random) {
  let planned = null; // a counter waiting for its moment
  let running = null; // a counter being carried out
  let hesitatingUntil = 0;
  let isHesitating = false;
  let isFree = true; // able to act, as opposed to mid-punch or stunned

  function updatePlans(step) {
    if (running && step >= running.endsAt) {
      if (running.wasWrong) hesitatingUntil = step + COUNTER.hesitateSteps;
      running = null;
    }
    if (planned && step >= planned.startsAt + COUNTER.windowSteps) planned = null; // too late
    if (planned && !running && isFree && step >= Math.max(planned.startsAt, hesitatingUntil)) {
      running = { ...planned, endsAt: step + COUNTER.windowSteps, hasCome: false, wasWrong: false };
      planned = null;
    }
  }

  return {
    get isCountering() {
      return running !== null;
    },
    get isHesitating() {
      return isHesitating;
    },

    // The body has now seen what the player did, so an old plan is out of date.
    seeResult({ guess, correct }) {
      if (running?.guess === guess && !correct) running.wasWrong = true;
      planned = null;
    },

    // `limits` are this round's rules for confidence and how often it may counter.
    consider(step, guess, expectedAt, limits) {
      if (guess.confidence < limits.confidenceNeeded || random() >= limits.counterLimit) return;
      planned = { guess, expectedAt, startsAt: Math.max(step, expectedAt - COUNTER.lead[guess.move]) };
    },

    // True if the enemy is acting on this guess, or will before it can see that
    // the player has already moved.
    isActingOn(guess, moveStartedAt) {
      if (running?.guess === guess) return true;
      return isFree && planned?.guess === guess && planned.startsAt < moveStartedAt + ENEMY_SIGHT_DELAY;
    },

    // Returns a command, or null when there is no counter to carry out.
    decide(step, self, seen) {
      isFree = !CANNOT_ACT.has(self.state);
      updatePlans(step);
      isHesitating = step < hesitatingUntil;
      if (isHesitating) return NO_COMMAND;
      if (!running) return null;

      const counter = COUNTERS[running.guess.move];
      const playerX = estimateX(seen);
      const situation = {
        self,
        seen,
        playerX,
        distance: Math.abs(playerX - self.x),
        toPlayer: playerX < self.x ? -1 : 1,
        stepsUntilExpected: running.expectedAt - step,
      };
      if (!running.hasCome && !running.wasWrong && counter.hasCome(situation)) {
        running.hasCome = true;
        running.endsAt = step + COUNTER.followSteps;
      }
      if (self.state === 'blockStun') return NO_COMMAND;
      if (!isFree) {
        running = null; // its own punch is out, or it has been hit: the counter is over
        return NO_COMMAND;
      }
      return running.hasCome ? counter.follow(situation) : counter.commit(situation);
    },

    startRound() {
      planned = null;
      running = null;
      hesitatingUntil = 0;
      isHesitating = false;
    },
  };
}
