// One sitting at the game: runs the match at a fixed speed, feeds it the player's
// and the enemy's commands, and tells the screen what happened.

import { NO_COMMAND } from './game/fighter.js';
import { createMatch, stepMatch } from './game/match.js';
import { createStepClock } from './game/stepClock.js';
import { visibleState } from './game/visible.js';
import { createEnemy } from './mind/enemy.js';

export function createSession(readPlayerCommand) {
  const eventListeners = new Set();
  const frameListeners = new Set();
  const stepClock = createStepClock();
  let match = createMatch();
  let enemy = startEnemy();
  let mode = 'waiting'; // 'waiting', 'running', 'paused' or 'finished'

  function startEnemy() {
    const mind = createEnemy();
    mind.startRound(1);
    return mind;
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
      match = createMatch();
      enemy = startEnemy();
      mode = 'running';
      announce({ type: 'roundStart', round: 1 });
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
