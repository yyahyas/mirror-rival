// The worked example in HOW_IT_LEARNS.md must match what the code really does.

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { LEARNING } from '../src/config/balance.js';
import { createPredictor } from '../src/mind/predictor.js';
import { createGuessBook } from '../src/mind/sealedGuess.js';

const doc = readFileSync('HOW_IT_LEARNS.md', 'utf8');
const percent = (share) => `${(share * 100).toFixed(1)}%`;

it('HOW_IT_LEARNS.md gives the numbers the code produces', () => {
  const moves = doc.match(/^> (approach.*)$/m)[1].replaceAll('*', '').toUpperCase().split(', ');
  const round2 = LEARNING.rounds[1];
  const predictor = createPredictor();
  const guesses = createGuessBook();

  let right = 0;
  guesses.seal(0, predictor.predict(round2));
  for (const move of moves) {
    right += guesses.check({ move, startedAt: 1 }).correct;
    predictor.learn({ move, band: 'near' });
    guesses.seal(0, predictor.predict(round2));
  }

  for (const patternLength of [0, 1, 2]) {
    const { chances } = predictor.predict({ patternLength, useDistance: false });
    expect(doc).toContain(`**${percent(chances.PUNCH)}**`);
  }
  const { chances, confidence } = guesses.current;
  for (const [move, chance] of Object.entries(chances)) expect(doc).toContain(`${move} ${percent(chance)}`);
  expect(doc).toContain(`Only ${right} of its ${moves.length} guesses`);
  expect(doc).toContain(`= **${percent(confidence)}**`);
});

it('HOW_IT_LEARNS.md names files that exist', () => {
  const files = [...doc.matchAll(/`((?:src|tests)\/[^`]+)`/g)].map((match) => match[1]);
  expect(files.length).toBeGreaterThan(5);
  for (const file of files) expect(() => readFileSync(file)).not.toThrow();
});
