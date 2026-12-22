// Turns uneven screen frames into even game steps, so a 120 Hz phone and a
// 60 Hz laptop play at exactly the same speed.

import { STEPS_PER_SECOND } from '../config/balance.js';

const STEP_MS = 1000 / STEPS_PER_SECOND;
const LONGEST_FRAME_MS = 100; // after a long stall, slow down instead of jumping ahead

export function createStepClock() {
  let saved = 0;
  return {
    // How many steps to run for a frame that took `ms`.
    advance(ms) {
      saved += Math.min(Math.max(ms, 0), LONGEST_FRAME_MS);
      const steps = Math.floor(saved / STEP_MS + 1e-9);
      saved = Math.max(0, saved - steps * STEP_MS);
      return steps;
    },
    // How far the screen is between the last step and the next one, 0 to 1.
    get blend() {
      return saved / STEP_MS;
    },
  };
}
