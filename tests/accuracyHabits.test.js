import { describe, expect, it } from 'vitest';
import { accuracyByRound } from './accuracy.js';
import { detailedHabit, mostlyHabit, simpleHabit } from './scriptedMoves.js';

describe('accuracy against a player with habits and some random moves', { timeout: 30_000 }, () => {
  it('rises from round to round against a player with habits', () => {
    const rounds = accuracyByRound(mostlyHabit(0.8, detailedHabit));
    expect(rounds[1]).toBeGreaterThan(rounds[0]);
    expect(rounds[2]).toBeGreaterThan(rounds[1]);
  });

  it('rises from round to round even when the habit is simple', () => {
    const rounds = accuracyByRound(mostlyHabit(0.8, simpleHabit), 1200);
    expect(rounds[1]).toBeGreaterThan(rounds[0]);
    expect(rounds[2]).toBeGreaterThan(rounds[1]);
  });
});
