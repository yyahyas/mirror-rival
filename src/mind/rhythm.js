// Learns *when* the next move usually comes: the pause between one move being
// recorded and the next one starting. The pause after a punch is not like the
// pause after a jump, so each kind of move has its own.

import { RHYTHM } from '../config/balance.js';

export function createRhythm() {
  const pausesAfter = new Map();
  let last = null;

  return {
    note(recorded) {
      if (last) {
        const pauses = [...(pausesAfter.get(last.move) ?? []), recorded.startedAt - last.recordedAt];
        pausesAfter.set(last.move, pauses.slice(-RHYTHM.remembered));
      }
      last = recorded;
    },
    // The middle value, so one long hesitation does not spoil the timing.
    expectedPause() {
      const pauses = pausesAfter.get(last?.move);
      if (!pauses) return RHYTHM.startingGuess;
      const sorted = [...pauses].sort((a, b) => a - b);
      return sorted[Math.floor(sorted.length / 2)];
    },
    startRound() {
      last = null;
    },
  };
}
