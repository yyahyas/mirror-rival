// Plays the score. Notes are handed to the sound card a moment early, so the beat
// stays steady even when a frame is late.

import { MOODS, notesAt, STEPS_PER_BAR } from './score.js';

const AHEAD_SECONDS = 0.16;
const CHECK_EVERY_MS = 40;
const RELEASE_SECONDS = 0.3;

function secondsPerStep(moodName) {
  return 60 / MOODS[moodName].tempo / 4;
}

// Starts everything the score asks for on one step.
function playStep(context, out, instruments, moodName, step, at) {
  for (const { instrument, pitch, gain, pan, steps } of notesAt(moodName, step)) {
    const source = context.createBufferSource();
    source.buffer = instruments[instrument];
    source.playbackRate.value = 2 ** (pitch / 12);
    const volume = context.createGain();
    volume.gain.setValueAtTime(gain, at);
    if (steps) {
      // Long notes make way for the next bar.
      const end = at + steps * secondsPerStep(moodName);
      volume.gain.setValueAtTime(gain, end);
      volume.gain.linearRampToValueAtTime(0, end + RELEASE_SECONDS);
    }
    const place = context.createStereoPanner();
    place.pan.value = pan;
    source.connect(volume).connect(place).connect(out);
    source.start(at);
    if (steps) source.stop(at + steps * secondsPerStep(moodName) + RELEASE_SECONDS);
  }
}

export function createMusic(context, out, instruments) {
  let mood = null;
  let step = 0;
  let nextAt = 0;
  let part = null; // each mood plays through its own volume, so the old one can fade

  function schedule() {
    if (!mood || context.state !== 'running') return;
    // After a pause, carry on from now instead of rushing through missed notes.
    if (nextAt < context.currentTime) nextAt = context.currentTime + 0.05;
    while (nextAt < context.currentTime + AHEAD_SECONDS) {
      playStep(context, part.gain, instruments, mood, step, nextAt);
      nextAt += secondsPerStep(mood);
      step = (step + 1) % (STEPS_PER_BAR * 8);
    }
  }
  setInterval(schedule, CHECK_EVERY_MS);

  return {
    // Changes the music at once. `delay` leaves room for a win or lose sound.
    setMood(name, delay = 0) {
      if (name === mood) return;
      const now = context.currentTime;
      if (part) {
        part.gain.gain.setTargetAtTime(0, now, 0.08);
        setTimeout((old) => old.gain.disconnect(), 800, part);
      }
      const gain = context.createGain();
      gain.connect(out);
      part = { gain };
      mood = name;
      step = 0;
      nextAt = now + 0.05 + delay;
    },
  };
}
