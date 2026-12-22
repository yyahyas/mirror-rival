import { describe, expect, it } from 'vitest';
import { accuracyByRound } from './accuracy.js';
import { fullyRandom } from './scriptedMoves.js';

describe('accuracy against pure chance', { timeout: 30_000 }, () => {
  it('stays near 20% against a fully random player', () => {
    const rounds = accuracyByRound(fullyRandom, 800);
    for (const share of rounds) {
      expect(share).toBeGreaterThan(0.18);
      expect(share).toBeLessThan(0.22);
    }
  });
});
