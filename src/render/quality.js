// Watches the frame rate and lowers the effects if the device is struggling.
//
// A low frame rate does not always mean the game is too heavy: phones and laptops
// also slow their screens to save battery. So every step down is a test. If it did
// not make frames any faster, the picture is put back and left alone.

const FRAMES_PER_CHECK = 60;
const SLOWEST_AVERAGE_MS = 1000 / 48;
const WORTHWHILE_GAIN = 0.9; // frames must take at least 10% less time
const LEVELS = [
  { sharpness: 1, particleShare: 1, isSimple: false },
  { sharpness: 0.75, particleShare: 0.6, isSimple: false },
  { sharpness: 0.55, particleShare: 0.35, isSimple: true },
];

export function createQuality(onChange) {
  let level = 0;
  let frames = 0;
  let total = 0;
  let slowChecks = 0;
  let averageBefore = null; // set while waiting to see if a step down helped
  let isSettled = false;

  function setLevel(next) {
    level = next;
    slowChecks = 0;
    onChange();
  }

  function check(average) {
    if (averageBefore !== null) {
      const helped = average < averageBefore * WORTHWHILE_GAIN;
      averageBefore = null;
      if (!helped) {
        isSettled = true;
        setLevel(level - 1);
        return;
      }
    }
    slowChecks = average > SLOWEST_AVERAGE_MS ? slowChecks + 1 : 0;
    if (slowChecks < 2 || level === LEVELS.length - 1) return; // one slow second can be anything
    averageBefore = average;
    setLevel(level + 1);
  }

  return {
    get sharpness() {
      return LEVELS[level].sharpness;
    },
    get particleShare() {
      return LEVELS[level].particleShare;
    },
    get isSimple() {
      return LEVELS[level].isSimple;
    },
    note(frameMs) {
      if (isSettled || frameMs > 250) return; // over 250 ms the tab was hidden, not slow
      frames += 1;
      total += frameMs;
      if (frames < FRAMES_PER_CHECK) return;
      const average = total / frames;
      frames = 0;
      total = 0;
      check(average);
    },
  };
}
