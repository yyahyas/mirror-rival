// The tutorial's five short tasks. It stands in for the enemy: the shadow's body
// follows a simple script, but its mind is the real one, learning from the first
// step. So the last task, being predicted, is a genuine prediction.

import { DISTANCE } from '../config/balance.js';
import { NO_COMMAND } from '../game/fighter.js';
import { createEnemy } from '../mind/enemy.js';

export const TASKS = ['walk', 'jump', 'punch', 'block', 'predict'];

const PLAYER = 0;
const SHADOW = 1;
const HITS_NEEDED = 2;
const PRAISE_STEPS = 40; // a short breath between tasks
const LAST_LOOK_STEPS = 80; // time to see the card and the cue at the end
const PUNCHING_DISTANCE = 120;
const STEPS_BETWEEN_PUNCHES = 75;

export function createLesson() {
  const mind = createEnemy();
  let task = 0;
  let isPassed = false; // the current task is done, and the praise is showing
  let steps = 0; // since the task began, or since it was passed
  let hits = 0;
  let news = [];

  const current = () => TASKS[task];

  function pass() {
    if (isPassed) return;
    isPassed = true;
    steps = 0;
  }

  function script(self, distance, toPlayer) {
    const stepCloser = distance > PUNCHING_DISTANCE ? { ...NO_COMMAND, move: toPlayer } : NO_COMMAND;
    if (isPassed) return NO_COMMAND;
    if (current() === 'block') {
      const isTime = steps % STEPS_BETWEEN_PUNCHES === STEPS_BETWEEN_PUNCHES - 1;
      return isTime && distance <= DISTANCE.near ? { ...NO_COMMAND, punch: true } : stepCloser;
    }
    if (current() === 'predict') return mind.guess.move === 'PUNCH' ? { ...NO_COMMAND, block: true } : stepCloser;
    return NO_COMMAND;
  }

  return {
    get task() {
      return current();
    },
    get isPassed() {
      return isPassed;
    },
    get isDone() {
      return isPassed && current() === 'predict' && steps >= LAST_LOOK_STEPS;
    },
    get guess() {
      return mind.guess;
    },
    get limits() {
      return mind.limits;
    },
    isCountering: false,
    isHesitating: false,

    startRound(round) {
      mind.startRound(round);
    },

    decide(self, player) {
      steps += 1;
      if (isPassed && steps >= PRAISE_STEPS && current() !== 'predict') {
        task += 1;
        isPassed = false;
        steps = 0;
      }
      const wasGuarding = self.state === 'block' || self.state === 'blockStun';
      mind.decide(self, player); // it watches and learns; the script moves its body
      const latest = mind.takeNews();
      if (current() === 'predict' && !isPassed) {
        news = latest.map((result) => ({ ...result, actedOn: wasGuarding && result.guess.move === 'PUNCH' }));
        if (news.some(({ correct, actedOn }) => correct && actedOn)) pass();
      }

      const distance = Math.abs(self.x - player.x);
      if (current() === 'walk' && distance <= DISTANCE.near) pass();
      return script(self, distance, Math.sign(player.x - self.x));
    },

    takeNews() {
      const latest = news;
      news = [];
      return latest;
    },

    // Things that happened in the fight.
    react({ type, side }) {
      if (current() === 'jump' && type === 'land' && side === PLAYER) pass();
      if (current() === 'block' && type === 'block' && side === PLAYER) pass();
      if (current() === 'punch' && type === 'hit' && side === SHADOW) {
        hits += 1;
        if (hits >= HITS_NEEDED) pass();
      }
    },
  };
}
