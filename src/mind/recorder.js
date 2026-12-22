// Turns what is visible on screen into a list of the player's moves. A held walk
// or block counts once; every punch counts separately.
//
// A move is recorded as soon as it is clearly visible, and always before the
// player is able to start another one. That is what lets the next guess be
// sealed in time.

import { RECORDING } from '../config/balance.js';
import { distanceBand } from './distance.js';

const HELD_MOVES = new Set(['APPROACH', 'RETREAT', 'BLOCK']);

export function createRecorder() {
  let action = null; // what the player is doing: { move, startedAt, lastSeenAt, recorded }
  let previousStage = null;

  function record(step, distance) {
    action.recorded = true;
    return { move: action.move, startedAt: action.startedAt, recordedAt: step, band: distanceBand(distance) };
  }

  return {
    // Call once per step. Returns the move that has just become clear, or null.
    watch(step, player, enemyX) {
      const distance = Math.abs(enemyX - player.x);
      const move = visibleMove(player, enemyX);
      const isNewPunch = move === 'PUNCH' && player.stage === 'windup' && previousStage !== 'windup';
      previousStage = player.stage;

      // A punch knocked away during its wind-up was still the player's choice.
      if (action?.move === 'PUNCH' && !action.recorded && move !== 'PUNCH') return record(step, distance);

      if (move === null) {
        const canResume = HELD_MOVES.has(action?.move) && step - action.lastSeenAt <= RECORDING.mergeSteps;
        if (!canResume) action = null;
        return null;
      }
      if (action?.move !== move || isNewPunch) action = { move, startedAt: step, lastSeenAt: step, recorded: false };
      action.lastSeenAt = step;

      if (action.recorded || !isClear(action, player, step)) return null;
      return record(step, distance);
    },
    startRound() {
      action = null;
      previousStage = null;
    },
  };
}

function visibleMove(player, enemyX) {
  switch (player.state) {
    case 'walk':
      return Math.sign(enemyX - player.x) === player.walkDirection ? 'APPROACH' : 'RETREAT';
    case 'jump':
      return 'JUMP';
    case 'punch':
    case 'airPunch':
      return 'PUNCH';
    case 'block':
    case 'blockStun':
      return 'BLOCK';
    default:
      return null; // standing, landing or stunned
  }
}

function isClear(action, player, step) {
  if (action.move === 'JUMP') return true;
  if (action.move === 'PUNCH') return player.stage !== 'windup';
  if (player.state === 'blockStun') return true; // it stopped a punch, however short
  return step - action.startedAt >= RECORDING.holdSteps;
}
