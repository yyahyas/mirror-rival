// Do the right players win? Each number is a share of whole matches.

import { describe, expect, it } from 'vitest';
import { enemyWithoutLearning, playMatch } from './playMatch.js';
import { buttonMasher, creatureOfHabit, variedPlayer } from './scriptedPlayers.js';

function winShare(player, matches, makeEnemy) {
  let wins = 0;
  for (let seed = 1; seed <= matches; seed += 1) wins += playMatch(player, seed, makeEnemy).playerWon;
  return wins / matches;
}

describe('full matches', { timeout: 60_000 }, () => {
  it('a button-masher usually loses', () => {
    expect(winShare(buttonMasher, 200)).toBeLessThan(0.3);
  });

  it('a player who varies their moves wins roughly half', () => {
    const share = winShare(variedPlayer, 300);
    expect(share).toBeGreaterThan(0.42);
    expect(share).toBeLessThan(0.58);
  });

  it('learning is what beats a predictable player', () => {
    const withLearning = winShare(creatureOfHabit, 150);
    const without = winShare(creatureOfHabit, 150, enemyWithoutLearning);
    expect(withLearning).toBeLessThan(0.15);
    expect(without).toBeGreaterThan(withLearning + 0.2);
  });
});
