// The music, written as rules instead of a recording, so it can grow with the
// match. It tells the same story as the game: the player has a tune, and the
// shadow owns its mirror image. In round 1 you play alone. In round 2 the shadow
// answers after you. In round 3 it plays first.

export const STEPS_PER_BAR = 16;

const SCALE = [0, 2, 3, 5, 7, 8, 10]; // natural minor, in semitones
const BAR_ROOTS = [0, 0, -2, -1, 0, 0, -4, -3]; // the chord under each bar, as a place in the scale
const TUNE = [0, null, 4, null, 7, null, 4, null, 2, null, 4, 5, null, null, 4, null];
const TUNE_STEPS = STEPS_PER_BAR;

// mirror: how many steps after the player's tune the shadow's comes. Negative is
// before it.
export const MOODS = {
  title: { tempo: 78, padGain: 0.5, tuneGain: 0.26, mirror: 2, isSparse: true },
  round1: { tempo: 104, padGain: 0.34, tuneGain: 0.26, kick: [0, 8], hat: [4, 12], bass: [0, 6, 8, 14] },
  round2: { tempo: 116, padGain: 0.32, tuneGain: 0.26, mirror: 2, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], bass: [0, 3, 6, 8, 11, 14] },
  round3: {
    tempo: 130,
    padGain: 0.3,
    tuneGain: 0.28,
    mirror: -2,
    kick: [0, 4, 8, 12, 14],
    snare: [4, 12],
    hat: [0, 2, 3, 6, 8, 10, 11, 14],
    bass: [0, 2, 3, 6, 8, 10, 11, 14],
  },
};

export function semitones(place) {
  const octave = Math.floor(place / SCALE.length);
  return octave * 12 + SCALE[place - octave * SCALE.length];
}

function tuneAt(step) {
  const wrapped = ((step % TUNE_STEPS) + TUNE_STEPS) % TUNE_STEPS;
  return TUNE[wrapped];
}

// Every note that starts on this step: { instrument, pitch (semitones), gain, pan, steps }.
export function notesAt(moodName, step) {
  const mood = MOODS[moodName];
  const inBar = step % STEPS_PER_BAR;
  const bar = Math.floor(step / STEPS_PER_BAR) % BAR_ROOTS.length;
  const root = BAR_ROOTS[bar];
  const notes = [];

  if (inBar === 0) {
    for (const place of [0, 2, 4]) {
      notes.push({ instrument: 'pad', pitch: semitones(root + place), gain: mood.padGain, pan: 0, steps: STEPS_PER_BAR });
    }
  }
  if (mood.kick?.includes(inBar)) notes.push({ instrument: 'kick', pitch: 0, gain: 0.8, pan: 0 });
  if (mood.snare?.includes(inBar)) notes.push({ instrument: 'snare', pitch: 0, gain: 0.42, pan: 0 });
  if (mood.hat?.includes(inBar)) notes.push({ instrument: 'hat', pitch: 0, gain: inBar % 4 === 2 ? 0.2 : 0.12, pan: 0.2 });
  if (mood.bass?.includes(inBar)) notes.push({ instrument: 'bass', pitch: semitones(root), gain: 0.55, pan: 0 });

  // On the title every other bar rests, so the tune sounds like a question.
  if (mood.isSparse && bar % 2 === 1) return notes;
  const yours = tuneAt(inBar);
  if (yours !== null) notes.push({ instrument: 'pluck', pitch: semitones(root + yours), gain: mood.tuneGain, pan: -0.45 });
  if (mood.mirror === undefined) return notes;
  const theirs = tuneAt(inBar - mood.mirror);
  // Upside down: every step up in the player's tune becomes a step down.
  if (theirs !== null) notes.push({ instrument: 'shadow', pitch: semitones(root + 7 - theirs), gain: mood.tuneGain, pan: 0.45 });
  return notes;
}
