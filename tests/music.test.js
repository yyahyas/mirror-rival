import { describe, expect, it } from 'vitest';
import { INSTRUMENTS } from '../src/audio/instruments.js';
import { MOODS, notesAt, semitones, STEPS_PER_BAR } from '../src/audio/score.js';

const oneLoop = (mood) => Array.from({ length: STEPS_PER_BAR * 8 }, (_, step) => notesAt(mood, step));
const firstStepOf = (mood, instrument) => oneLoop(mood).findIndex((notes) => notes.some((note) => note.instrument === instrument));

describe('the music', () => {
  it('gets faster and busier every round', () => {
    const rounds = ['round1', 'round2', 'round3'];
    const busy = rounds.map((mood) => oneLoop(mood).flat().length);
    expect(busy[1]).toBeGreaterThan(busy[0]);
    expect(busy[2]).toBeGreaterThan(busy[1]);
    expect(MOODS.round2.tempo).toBeGreaterThan(MOODS.round1.tempo);
    expect(MOODS.round3.tempo).toBeGreaterThan(MOODS.round2.tempo);
  });

  it('gives the shadow no voice, then the second word, then the first', () => {
    expect(firstStepOf('round1', 'shadow')).toBe(-1);
    expect(MOODS.round2.mirror).toBeGreaterThan(0);
    expect(MOODS.round3.mirror).toBeLessThan(0);
  });

  it("plays the shadow's tune as the player's, upside down", () => {
    const notes = (mood, instrument) => oneLoop(mood).slice(0, STEPS_PER_BAR).flat().filter((note) => note.instrument === instrument);
    const yours = notes('round2', 'pluck').map((note) => note.pitch);
    const theirs = notes('round2', 'shadow').map((note) => note.pitch);
    expect(theirs).toHaveLength(yours.length);
    const highest = yours.indexOf(Math.max(...yours));
    const lowest = theirs.indexOf(Math.min(...theirs));
    expect((lowest - highest + yours.length) % yours.length).toBeLessThanOrEqual(1);
  });

  it('only uses instruments that exist, and notes from one scale', () => {
    const scale = new Set([0, 1, 2, 3, 4, 5, 6].map((place) => semitones(place)));
    for (const mood of Object.keys(MOODS)) {
      for (const { instrument, pitch } of oneLoop(mood).flat()) {
        expect(INSTRUMENTS).toHaveProperty(instrument);
        expect(scale.has(((pitch % 12) + 12) % 12)).toBe(true);
      }
    }
  });
});
