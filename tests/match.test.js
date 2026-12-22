import { describe, expect, it } from 'vitest';
import { MATCH } from '../src/config/balance.js';
import { createStepClock } from '../src/game/stepClock.js';
import { fightAt, once, run } from './helpers.js';

describe('rounds', () => {
  it('ends on a knockout and moves to the next round', () => {
    const match = fightAt(140);
    match.fighters[1].health = 1;
    const events = run(match, 40, once({ punch: true }));
    expect(events.at(-1)).toMatchObject({ type: 'roundEnd', winner: 0, reason: 'ko' });
    run(match, MATCH.roundEndSteps);
    expect(match).toMatchObject({ round: 2, wins: [1, 0], phase: 'intro' });
  });

  it('gives the round to higher health when time runs out', () => {
    const match = fightAt(400);
    match.fighters[0].health = 40;
    const events = run(match, MATCH.roundSteps);
    expect(events.at(-1)).toMatchObject({ type: 'roundEnd', winner: 1, reason: 'time' });
  });

  it('replays a tied round without changing the score', () => {
    const match = fightAt(400);
    const events = run(match, MATCH.roundSteps + MATCH.roundEndSteps);
    expect(events.find((event) => event.type === 'roundEnd').winner).toBe('tie');
    expect(match).toMatchObject({ round: 1, wins: [0, 0], phase: 'intro' });
  });

  it('ends the match after two wins', () => {
    const match = fightAt(140);
    match.wins = [1, 1];
    match.round = 3;
    match.fighters[1].health = 1;
    const events = run(match, 60 + MATCH.roundEndSteps, once({ punch: true }));
    expect(events.at(-1)).toMatchObject({ type: 'matchEnd', winner: 0 });
    expect(match.phase).toBe('over');
  });
});

describe('fixed speed', () => {
  it.each([30, 60, 75, 120, 144])('runs 600 steps in ten seconds at %i Hz', (hertz) => {
    const clock = createStepClock();
    let steps = 0;
    for (let frame = 0; frame < hertz * 10; frame += 1) steps += clock.advance(1000 / hertz);
    expect(Math.abs(steps - 600)).toBeLessThanOrEqual(1);
  });

  it('does not jump ahead after a long stall', () => {
    expect(createStepClock().advance(10_000)).toBeLessThanOrEqual(6);
  });
});
