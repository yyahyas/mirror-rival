import { describe, expect, it } from 'vitest';
import { createQuality } from '../src/render/quality.js';

// Plays frames on a pretend device, whose speed may depend on the sharpness.
function play(device, frames, quality = createQuality(() => {})) {
  for (let i = 0; i < frames; i += 1) quality.note(device(quality.sharpness));
  return quality;
}

describe('automatic quality', () => {
  it('stays at full quality on a 60 Hz or 120 Hz screen', () => {
    expect(play(() => 1000 / 60, 1200).sharpness).toBe(1);
    expect(play(() => 1000 / 120, 1200).sharpness).toBe(1);
  });

  it('steps down on a weak graphics chip, only as far as needed', () => {
    const weak = (sharpness) => Math.max(1000 / 60, 26 * sharpness ** 2);
    expect(play(weak, 1200).sharpness).toBe(0.75);
    const veryWeak = (sharpness) => Math.max(1000 / 60, 60 * sharpness ** 2);
    expect(play(veryWeak, 1200).sharpness).toBe(0.55);
  });

  it('keeps full quality when the screen itself is slow, as in battery saving', () => {
    expect(play(() => 1000 / 30, 1200).sharpness).toBe(1);
    expect(play(() => 1000 / 40, 1200).sharpness).toBe(1);
  });

  it('ignores one slow second and a hidden tab', () => {
    const quality = play(() => 1000 / 30, 60);
    play(() => 1000 / 60, 60, quality);
    quality.note(8000);
    play(() => 1000 / 60, 120, quality);
    expect(quality.sharpness).toBe(1);
  });
});
