import { describe, expect, it } from 'vitest';
import { fitView } from '../src/render/viewport.js';

describe('fitting the play area to a screen', () => {
  it.each([
    [1920, 1080, 1],
    [1366, 768, 1],
    [844, 390, 3],
    [667, 375, 2],
    [1024, 1366, 2],
    [3840, 2160, 1],
  ])('shows all of it at %i x %i', (width, height, ratio) => {
    const view = fitView(width, height, ratio);
    expect(width / view.unit).toBeGreaterThanOrEqual(1280 - 1e-9);
    expect(height / view.unit).toBeGreaterThanOrEqual(720 - 1e-9);
    expect(view.canvasWidth * view.canvasScale).toBeCloseTo(width, 6);
    expect(view.canvasWidth / view.canvasHeight).toBeCloseTo(width / height, 1);
    expect(view.canvasWidth * view.canvasHeight).toBeLessThan(2_210_000);
  });
});
