import { describe, expect, it } from 'vitest';
import { visibleState } from '../src/game/visible.js';
import { createMatch, stepMatch } from '../src/game/match.js';
import { createEnemy } from '../src/mind/enemy.js';
import { seededRandom } from './helpers.js';

describe('equal fighters', () => {
  it('gives neither side an advantage when the same mind plays both', { timeout: 30_000 }, () => {
    const roundWins = [0, 0];
    for (let seed = 1; roundWins[0] + roundWins[1] < 300; seed += 1) {
      const random = seededRandom(seed);
      const minds = [createEnemy(random), createEnemy(random)];
      minds.forEach((mind) => mind.startRound(1));
      const match = createMatch();
      while (match.phase !== 'over') {
        const [left, right] = match.fighters.map(visibleState);
        const events = stepMatch(match, [minds[0].decide(left, right), minds[1].decide(right, left)]);
        const next = events.find(({ type }) => type === 'roundStart');
        if (next) minds.forEach((mind) => mind.startRound(next.round));
      }
      for (const { winner } of match.results) roundWins[winner] += 1;
    }
    // With 300 rounds, chance alone gives 50% plus or minus about 6%.
    const leftShare = roundWins[0] / (roundWins[0] + roundWins[1]);
    expect(leftShare).toBeGreaterThan(0.42);
    expect(leftShare).toBeLessThan(0.58);
  });
});
