// One recording of each instrument, made in code. Other notes are the same
// recording played faster or slower.

import { noise, tone } from './synth.js';

const D2 = 73.42;
const D3 = 146.83;
const D4 = 293.66;

export const INSTRUMENTS = {
  kick: {
    seconds: 0.3,
    level: 0.9,
    draw(c, out) {
      tone(c, out, { from: 150, to: 42, length: 0.28, attack: 0.001 });
      noise(c, out, { from: 2600, to: 300, length: 0.02, attack: 0.001, gain: 0.4 });
    },
  },
  snare: {
    seconds: 0.2,
    level: 0.8,
    draw(c, out) {
      noise(c, out, { filter: 'bandpass', from: 2300, to: 1500, q: 0.6, length: 0.18, attack: 0.001 });
      tone(c, out, { from: 210, to: 150, length: 0.09, attack: 0.001, gain: 0.5 });
    },
  },
  hat: {
    seconds: 0.06,
    level: 0.7,
    draw(c, out) {
      noise(c, out, { filter: 'highpass', from: 7500, length: 0.05, attack: 0.001 });
    },
  },
  bass: {
    seconds: 0.34,
    level: 0.8,
    draw(c, out) {
      tone(c, out, { type: 'sawtooth', from: D2, length: 0.32, attack: 0.005, cutoff: 900 });
      tone(c, out, { from: D2, length: 0.32, attack: 0.005 });
    },
  },
  pluck: {
    seconds: 0.7,
    level: 0.8,
    draw(c, out) {
      tone(c, out, { type: 'triangle', from: D4, length: 0.65, attack: 0.003 });
      tone(c, out, { from: D4 * 2, length: 0.3, attack: 0.003, gain: 0.35 });
    },
  },
  // The shadow's voice: the same note, but darker and slightly out of tune.
  shadow: {
    seconds: 0.7,
    level: 0.7,
    draw(c, out) {
      tone(c, out, { type: 'sawtooth', from: D4 * 0.996, length: 0.6, attack: 0.004, cutoff: 1500 });
      tone(c, out, { type: 'sawtooth', from: D4 * 1.006, length: 0.6, attack: 0.004, cutoff: 1500 });
    },
  },
  pad: {
    seconds: 4,
    level: 0.5,
    draw(c, out) {
      const soft = c.createBiquadFilter();
      soft.frequency.value = 620;
      soft.connect(out);
      for (const detune of [0.994, 1, 1.007]) {
        tone(c, soft, { type: 'sawtooth', from: D3 * detune, length: 4, attack: 0.4, hold: 2.8, gain: 0.4 });
      }
    },
  },
};
