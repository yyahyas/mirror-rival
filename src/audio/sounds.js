// The recipe for every sound effect. `level` is its loudness next to the others.
// Phone speakers cannot play very low notes, so every thud also has a higher part.

import { glass, noise, tone } from './synth.js';

const NOTE = { D3: 146.83, F3: 174.61, A3: 220, Bb3: 233.08, C4: 261.63, D4: 293.66, Fs4: 369.99, A4: 440, D5: 587.33, Fs5: 739.99, A5: 880, D6: 1174.66 };

export const SOUNDS = {
  step: {
    seconds: 0.09,
    level: 0.16,
    draw(c, out) {
      noise(c, out, { filter: 'bandpass', from: 1700, to: 800, q: 1.2, length: 0.06, gain: 1.6 });
      tone(c, out, { from: 190, to: 90, length: 0.07, gain: 0.35 });
    },
  },
  jump: {
    seconds: 0.24,
    level: 0.34,
    draw(c, out) {
      tone(c, out, { type: 'triangle', from: 190, to: 560, length: 0.2, attack: 0.02, gain: 0.8 });
      noise(c, out, { filter: 'bandpass', from: 700, to: 2400, length: 0.22, attack: 0.05, gain: 0.2 });
    },
  },
  land: {
    seconds: 0.2,
    level: 0.44,
    draw(c, out) {
      tone(c, out, { from: 170, to: 52, length: 0.18 });
      noise(c, out, { from: 2600, to: 260, length: 0.14, gain: 1.3 });
    },
  },
  swing: {
    seconds: 0.2,
    level: 0.32,
    draw(c, out) {
      noise(c, out, { filter: 'bandpass', from: 600, to: 3400, q: 1.6, length: 0.1, attack: 0.06 });
      noise(c, out, { filter: 'bandpass', from: 3400, to: 700, q: 1.6, at: 0.07, length: 0.12, attack: 0.01 });
    },
  },
  hit: {
    seconds: 0.32,
    level: 0.86,
    draw(c, out) {
      noise(c, out, { from: 5200, to: 260, length: 0.12, attack: 0.001 });
      tone(c, out, { from: 210, to: 44, length: 0.28, attack: 0.001, gain: 1.1 });
      tone(c, out, { type: 'square', from: 320, to: 70, length: 0.05, attack: 0.001, gain: 0.4 });
    },
  },
  block: {
    seconds: 0.34,
    level: 0.5,
    draw(c, out) {
      // Notes that do not belong together ring like struck metal.
      for (const [from, gain] of [[620, 0.7], [1043, 0.55], [1688, 0.4], [2747, 0.25]]) {
        tone(c, out, { type: 'triangle', from, to: from * 0.985, length: 0.32, attack: 0.001, gain });
      }
      tone(c, out, { from: 160, to: 80, length: 0.1, attack: 0.001 });
    },
  },
  guardBreak: {
    seconds: 0.95,
    level: 0.8,
    draw(c, out) {
      glass(c, out, { pieces: 34, spread: 0.7 });
      tone(c, out, { from: 170, to: 36, length: 0.5, attack: 0.001, gain: 1.2 });
    },
  },
  read: {
    seconds: 0.62,
    level: 0.6,
    draw(c, out) {
      // Two quick notes falling to an uneasy distance: a lock snapping shut.
      for (const [from, at] of [[NOTE.D5, 0], [415.3, 0.09]]) {
        tone(c, out, { type: 'sawtooth', from, at, length: 0.5, attack: 0.002, gain: 0.5, cutoff: 3600 });
        tone(c, out, { type: 'sawtooth', from: from * 1.012, at, length: 0.5, attack: 0.002, gain: 0.5, cutoff: 3600 });
      }
      tone(c, out, { from: 104, to: 52, at: 0.09, length: 0.5, gain: 0.8 });
    },
  },
  fooled: {
    seconds: 0.75,
    level: 0.58,
    draw(c, out) {
      // A bright climb, with the mirror cracking underneath.
      [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.D6].forEach((from, i) => {
        tone(c, out, { type: 'triangle', from, at: i * 0.055, length: 0.4, gain: 0.7 });
      });
      glass(c, out, { pieces: 10, spread: 0.3, gain: 0.5 });
    },
  },
  ko: {
    seconds: 1.7,
    level: 0.95,
    draw(c, out) {
      tone(c, out, { from: 130, to: 26, length: 1.6, attack: 0.002, gain: 1.4 });
      noise(c, out, { from: 6000, to: 90, length: 1.1, attack: 0.001 });
      glass(c, out, { at: 0.05, pieces: 26, spread: 0.9, gain: 0.45 });
    },
  },
  roundStart: {
    seconds: 1.7,
    level: 0.5,
    draw(c, out) {
      // A low bell.
      for (const [times, gain, length] of [[1, 1, 1.6], [2.01, 0.6, 1.2], [2.74, 0.45, 0.9], [4.07, 0.25, 0.6], [5.4, 0.18, 0.4]]) {
        tone(c, out, { from: NOTE.D3 * times, length, attack: 0.003, gain });
      }
    },
  },
  fight: {
    seconds: 0.5,
    level: 0.55,
    draw(c, out) {
      for (const from of [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.A4]) {
        tone(c, out, { type: 'sawtooth', from, length: 0.45, attack: 0.002, gain: 0.5, cutoff: 5200 });
      }
      noise(c, out, { from: 7000, to: 700, length: 0.12, gain: 0.6 });
    },
  },
  win: {
    seconds: 2.4,
    level: 0.6,
    draw(c, out) {
      const climb = [NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.D5];
      climb.forEach((from, i) => tone(c, out, { type: 'triangle', from, at: i * 0.13, length: 0.4 }));
      for (const from of [NOTE.D4, NOTE.A4, NOTE.D5, NOTE.Fs5]) {
        tone(c, out, { type: 'sawtooth', from, at: 0.54, length: 1.8, attack: 0.02, gain: 0.45, cutoff: 3800 });
      }
    },
  },
  lose: {
    seconds: 2.4,
    level: 0.6,
    draw(c, out) {
      [NOTE.D4, NOTE.C4, NOTE.Bb3, NOTE.A3].forEach((from, i) => {
        tone(c, out, { type: 'sawtooth', from, at: i * 0.2, length: 0.5, attack: 0.02, gain: 0.6, cutoff: 1500 });
      });
      for (const from of [NOTE.D3 / 2, NOTE.D3, NOTE.F3]) {
        tone(c, out, { type: 'sawtooth', from, at: 0.8, length: 1.55, attack: 0.04, gain: 0.55, cutoff: 900 });
      }
    },
  },
  menu: {
    seconds: 0.1,
    level: 0.3,
    draw(c, out) {
      tone(c, out, { type: 'triangle', from: 740, to: 1110, length: 0.09, attack: 0.002 });
    },
  },
};
