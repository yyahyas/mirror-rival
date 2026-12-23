// The enemy must win by prediction. These tests fail if it could ever react to a
// key press, change a guess afterwards, or see anything that is not on screen.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ENEMY_SIGHT_DELAY } from '../src/config/balance.js';
import { createFighter } from '../src/game/fighter.js';
import { createMatch, stepMatch } from '../src/game/match.js';
import { visibleState } from '../src/game/visible.js';
import { createEnemy } from '../src/mind/enemy.js';
import { press, seededRandom } from './helpers.js';
import { playMatch } from './playMatch.js';
import { buttonMasher, ordinaryPlayer, randomPlayer, variedPlayer } from './scriptedPlayers.js';

const KEY_PRESSES = {
  approach: press({ move: 1 }),
  retreat: press({ move: -1 }),
  jump: press({ jump: true }),
  punch: press({ punch: true }),
  block: press({ block: true }),
};

describe('what the enemy is given', () => {
  it('has no route to the controls', () => {
    const files = readdirSync('src/mind');
    expect(files.length).toBeGreaterThan(8);
    for (const file of files) {
      const code = readFileSync(`src/mind/${file}`, 'utf8');
      const imports = [...code.matchAll(/from '(.+?)'/g)].map((match) => match[1]);
      for (const path of imports) expect(path, file).toMatch(/^(\.\/|\.\.\/config\/|\.\.\/game\/fighter\.js$)/);
      expect(code, file).not.toMatch(/window\.|document\.|addEventListener|\.buffered/);
    }
  });

  it('sees only what is drawn on screen', () => {
    const seen = Object.keys(visibleState(createFighter(1))).sort();
    expect(seen).toEqual(['driftSpeed', 'guard', 'health', 'height', 'riseSpeed', 'stage', 'state', 'walkDirection', 'x']);
  });
});

describe('the current key press', { timeout: 30_000 }, () => {
  // Replays the same fight up to the first clean moment after `earliest`, with both
  // fighters free and apart. Then it presses one key and records what the enemy does.
  function enemyAfter(keyPress, seed, earliest, steps) {
    const player = ordinaryPlayer(seededRandom(seed));
    const enemy = createEnemy(seededRandom(seed + 1));
    enemy.startRound(1);
    const match = createMatch();
    while (match.phase === 'intro') stepMatch(match, []);

    const after = [];
    let sealedBefore = null;
    for (let step = 0; after.length < steps; step += 1) {
      const [left, right] = match.fighters.map(visibleState);
      if (match.phase !== 'fight') return null; // the round ended first
      const isClean = left.state === 'idle' && right.state !== 'hit' && right.x - left.x > 260;
      if (step >= earliest && isClean) sealedBefore ??= enemy.guess;

      const usual = player(left, right);
      const enemyCommand = enemy.decide(right, left);
      if (sealedBefore) after.push(enemyCommand);
      stepMatch(match, [sealedBefore ? keyPress : usual, enemyCommand]);
    }
    return { sealedBefore, after };
  }

  it('changes nothing about the enemy for the next 0.25 seconds', () => {
    let moments = 0;
    let laterDifferences = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const earliest = 60 + (seed % 60) * 9;
      const results = Object.values(KEY_PRESSES).map((keyPress) => enemyAfter(keyPress, seed, earliest, 60));
      if (results.some((result) => result === null)) continue;
      moments += 1;
      for (const { sealedBefore, after } of results) {
        expect(sealedBefore).toEqual(results[0].sealedBefore);
        expect(after.slice(0, ENEMY_SIGHT_DELAY + 1)).toEqual(results[0].after.slice(0, ENEMY_SIGHT_DELAY + 1));
      }
      if (new Set(results.map(({ after }) => JSON.stringify(after))).size > 1) laterDifferences += 1;
    }
    expect(moments).toBeGreaterThan(25);
    expect(laterDifferences).toBeGreaterThan(moments / 2); // it does react later, so the check means something
  });
});

describe('sealed guesses', () => {
  const everyGuess = [buttonMasher, ordinaryPlayer, randomPlayer, variedPlayer].flatMap((player) =>
    [1, 2, 3, 4, 5].flatMap((seed) => playMatch(player, seed).guesses),
  );

  it('are always sealed before the move they predict begins', () => {
    expect(everyGuess.length).toBeGreaterThan(1000);
    const late = everyGuess.filter(({ guess, startedAt }) => guess.sealedAt >= startedAt);
    expect(late).toEqual([]);
  });

  it('cannot be changed afterwards', () => {
    const { guess } = everyGuess[0];
    expect(() => (guess.move = 'JUMP')).toThrow();
    expect(() => (guess.chances.JUMP = 1)).toThrow();
  });
});
