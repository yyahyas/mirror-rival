// One sitting at the game: runs the match or the tutorial at a fixed speed, feeds
// it the player's and the enemy's commands, and tells the screen what happened.

import { NO_COMMAND } from './game/fighter.js';
import { createMatch, createPractice, stepMatch } from './game/match.js';
import { createStepClock } from './game/stepClock.js';
import { visibleState } from './game/visible.js';
import { createEnemy } from './mind/enemy.js';
import { createLesson } from './tutorial/lesson.js';

export function createSession(readPlayerCommand) {
  const eventListeners = new Set();
  const frameListeners = new Set();
  const stepClock = createStepClock();
  let match;
  let enemy; // in the tutorial, the lesson takes the enemy's place
  let lesson = null;
  let mode = 'waiting'; // 'waiting', 'running', 'paused' or 'finished'
  prepare(createMatch(), createEnemy());

  function prepare(newMatch, newEnemy) {
    match = newMatch;
    enemy = newEnemy;
    enemy.startRound(1);
  }

  function announce(event) {
    for (const listener of eventListeners) listener(event);
  }

  function step() {
    // Always read, so presses made during the intro do not pile up.
    const playerCommand = readPlayerCommand();
    let enemyCommand = NO_COMMAND;
    if (match.phase === 'fight') {
      const [player, rival] = match.fighters.map(visibleState);
      enemyCommand = enemy.decide(rival, player);
      for (const result of enemy.takeNews()) announce({ type: 'guessChecked', ...result });
    }
    for (const event of stepMatch(match, [playerCommand, enemyCommand])) {
      if (event.type === 'roundStart') enemy.startRound(event.round);
      lesson?.react(event);
      announce(event);
    }
  }

  return {
    get match() {
      return match;
    },
    get enemy() {
      return enemy;
    },
    get lesson() {
      return lesson;
    },
    get running() {
      return mode === 'running';
    },
    get isPaused() {
      return mode === 'paused';
    },
    get blend() {
      return stepClock.blend;
    },
    // Returns a function that stops listening.
    onEvent(listener) {
      eventListeners.add(listener);
      return () => eventListeners.delete(listener);
    },
    onFrame(listener) {
      frameListeners.add(listener);
    },
    startMatch() {
      lesson = null;
      prepare(createMatch(), createEnemy());
      mode = 'running';
      announce({ type: 'matchStart' });
      announce({ type: 'roundStart', round: 1 });
    },
    startLesson() {
      lesson = createLesson();
      prepare(createPractice(), lesson);
      mode = 'running';
      announce({ type: 'lessonStart' });
    },
    setRunning(value) {
      mode = value ? 'running' : 'paused';
    },
    leave() {
      mode = 'waiting';
    },
    // The winner keeps moving behind the result window, but it can't be paused.
    finish() {
      mode = 'finished';
    },
    // Called once per screen frame.
    update(ms) {
      if (mode === 'running' || mode === 'finished') {
        for (let steps = stepClock.advance(ms); steps > 0; steps -= 1) step();
      }
      for (const listener of frameListeners) listener();
    },
  };
}
