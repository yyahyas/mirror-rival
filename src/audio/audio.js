// Everything you hear. Browsers only allow sound after the first tap or key, so
// the sounds are prepared quietly in the background and wait for that moment.

import { ARENA } from '../config/balance.js';
import { INSTRUMENTS } from './instruments.js';
import { createMusic } from './music.js';
import { SOUNDS } from './sounds.js';
import { renderSound } from './synth.js';

const OVERALL_LEVEL = 1.7; // the limiter catches anything too loud
const MUSIC_LEVEL = 0.38; // music sits under the fight
const PAUSED_LEVEL = 0.35;

async function renderAll(recipes) {
  const entries = Object.entries(recipes).map(async ([name, recipe]) => [name, await renderSound(recipe)]);
  return Object.fromEntries(await Promise.all(entries));
}

export function createAudio(settings) {
  let context = null; // exists only after the first tap or key
  let sounds = null;
  let music = null;
  let musicVolume;
  let soundVolume;
  let wantedMood = 'title';
  let isQuiet = false;
  let prepared = null;

  function prepare() {
    prepared ??= Promise.all([renderAll(SOUNDS), renderAll(INSTRUMENTS)]);
    return prepared;
  }

  // People hear loudness unevenly; squaring makes the slider feel even.
  function applyVolumes() {
    if (!context) return;
    const now = context.currentTime;
    musicVolume.gain.setTargetAtTime(settings.musicVolume ** 2 * MUSIC_LEVEL * (isQuiet ? PAUSED_LEVEL : 1), now, 0.05);
    soundVolume.gain.setTargetAtTime(settings.soundVolume ** 2, now, 0.02);
  }

  async function start() {
    context = new AudioContext({ latencyHint: 'interactive' });
    const limiter = context.createDynamicsCompressor(); // several hits at once stay clean
    limiter.threshold.value = -8;
    limiter.ratio.value = 12;
    limiter.connect(context.destination);
    const overall = context.createGain();
    overall.gain.value = OVERALL_LEVEL;
    overall.connect(limiter);
    musicVolume = context.createGain();
    soundVolume = context.createGain();
    musicVolume.gain.value = 0;
    musicVolume.connect(overall);
    soundVolume.connect(overall);
    applyVolumes();

    const [effects, instruments] = await prepare();
    sounds = effects;
    music = createMusic(context, musicVolume, instruments);
    music.setMood(wantedMood);
  }

  // Also wakes the sound after a phone call, or when the page is opened again.
  function wake() {
    if (!context) start().catch(() => {}); // the game is complete without sound
    else if (context.state !== 'running' && !document.hidden) context.resume();
  }
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(type, wake, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) context?.suspend();
    else context?.resume();
  });

  return {
    prepare,
    applyVolumes,
    get context() {
      return context;
    },
    // x: where in the arena it happens, so sounds come from the right side.
    // vary: small random change in pitch, so repeated sounds do not feel copied.
    play(name, { x = ARENA.width / 2, vary = 0, gain = 1 } = {}) {
      if (!sounds || context.state !== 'running') return;
      const source = context.createBufferSource();
      source.buffer = sounds[name];
      source.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
      const volume = context.createGain();
      volume.gain.value = gain;
      const place = context.createStereoPanner();
      place.pan.value = Math.max(-0.7, Math.min(0.7, (x / ARENA.width - 0.5) * 1.4));
      source.connect(volume).connect(place).connect(soundVolume);
      source.start();
    },
    setMood(name, delay) {
      wantedMood = name;
      music?.setMood(name, delay);
    },
    setQuiet(value) {
      isQuiet = value;
      applyVolumes();
    },
  };
}
