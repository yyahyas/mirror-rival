import { describe, expect, it } from 'vitest';
import { LEARNING } from '../src/config/balance.js';
import { createPredictor } from '../src/mind/predictor.js';
import { accuracyByRound } from './accuracy.js';
import { fixedPattern } from './scriptedMoves.js';

describe('predictor', () => {
  it.each([
    ['3-move pattern', ['APPROACH', 'PUNCH', 'RETREAT']],
    ['4-move pattern', ['APPROACH', 'PUNCH', 'BLOCK', 'PUNCH']],
    ['6-move pattern', ['APPROACH', 'PUNCH', 'RETREAT', 'APPROACH', 'JUMP', 'PUNCH']],
  ])('reaches 80%% by round 3 against a repeated %s', (name, pattern) => {
    const rounds = accuracyByRound(fixedPattern(pattern), 1);
    expect(rounds[2]).toBeGreaterThanOrEqual(0.8);
  });

  it('adapts when the player changes style', () => {
    const predictor = createPredictor();
    const settings = LEARNING.rounds[1];
    const play = (moves, times) => {
      for (let i = 0; i < times; i += 1) for (const move of moves) predictor.learn({ move, band: 'mid' });
    };
    play(['APPROACH', 'PUNCH'], 14);
    play(['APPROACH', 'JUMP'], 6);
    predictor.learn({ move: 'APPROACH', band: 'mid' });
    expect(predictor.predict(settings).move).toBe('JUMP');
  });

  it('gives chances that add up to 100%', () => {
    const predictor = createPredictor();
    for (const move of ['JUMP', 'PUNCH', 'JUMP', 'BLOCK', 'JUMP']) predictor.learn({ move, band: 'near' });
    const total = Object.values(predictor.predict(LEARNING.rounds[2]).chances).reduce((sum, chance) => sum + chance, 0);
    expect(total).toBeCloseTo(1, 10);
  });

  it('knows nothing before the first move', () => {
    const { chances } = createPredictor().predict(LEARNING.rounds[0]);
    expect(new Set(Object.values(chances))).toEqual(new Set([0.2]));
  });
});
