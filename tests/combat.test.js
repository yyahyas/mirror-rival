import { describe, expect, it } from 'vitest';
import { ARENA, BODY, ENEMY_SIGHT_DELAY, GUARD, MATCH, PUNCH, STUN } from '../src/config/balance.js';
import { fightAt, once, press, run } from './helpers.js';

const types = (events) => events.map((event) => event.type);

describe('punch', () => {
  it('hits once for the set damage when in range', () => {
    const match = fightAt(150);
    const events = run(match, 60, once({ punch: true }));
    expect(types(events).filter((type) => type === 'hit')).toHaveLength(1);
    expect(match.fighters[1].health).toBe(MATCH.health - PUNCH.damage);
  });

  it('misses out of range', () => {
    const match = fightAt(170);
    expect(types(run(match, 60, once({ punch: true })))).not.toContain('hit');
  });

  it('can be punished after a miss', () => {
    const match = fightAt(190);
    // The right fighter walks in once the missed punch has finished its hit window.
    const answer = (step) => (step >= 12 && step < 20 ? press({ move: -1 }) : once({ punch: true }, 20)(step));
    run(match, 40, once({ punch: true }), answer);
    expect(match.fighters[0].health).toBeLessThan(MATCH.health);
    expect(match.fighters[1].health).toBe(MATCH.health);
  });

  it('can be punished after being blocked', () => {
    const match = fightAt(140);
    const answer = (step) => (step < 14 ? press({ block: true }) : once({ punch: true }, 23)(step));
    const events = run(match, 60, once({ punch: true }), answer);
    expect(types(events)).toContain('block');
    expect(match.fighters[0].health).toBeLessThan(MATCH.health);
    expect(match.fighters[1].health).toBe(MATCH.health);
  });

  it('never leads to a guaranteed second hit, on the ground or from the air', () => {
    // Every distance and every air-punch timing, against someone who blocks as soon as they can.
    for (let distance = 70; distance <= 330; distance += 13) {
      for (let airPunchStep = 0; airPunchStep <= 42; airPunchStep += 3) {
        for (const cornered of [false, true]) {
          const match = fightAt(distance);
          if (cornered) match.fighters.forEach((fighter) => (fighter.x += ARENA.wallRight - 640 - distance / 2));
          let hits = 0;
          for (let step = 0; step < 110; step += 1) {
            const attack = press({ move: 1, jump: airPunchStep > 0 && step === 0, punch: step >= airPunchStep });
            const events = run(match, 1, attack, press({ block: hits > 0 }));
            hits += types(events).filter((type) => type === 'hit').length;
          }
          expect(hits, `distance ${distance}, air punch at ${airPunchStep}, cornered ${cornered}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('trades fairly when both punch at once', () => {
    const match = fightAt(140);
    run(match, 40, once({ punch: true }), once({ punch: true }));
    expect(match.fighters.map((fighter) => fighter.health)).toEqual([91, 91]);
  });

  it('is too quick for the enemy to block on sight', () => {
    expect(ENEMY_SIGHT_DELAY).toBeGreaterThan(PUNCH.windup);
  });
});

describe('jump', () => {
  it('goes over a punch and can hit on the way down', () => {
    const match = fightAt(230);
    const leap = (step) => press({ move: 1, jump: step === 0, punch: step === 28 });
    const events = run(match, 60, leap, once({ punch: true }, 8));
    expect(events.find((event) => event.type === 'hit').side).toBe(1);
    expect(match.fighters[0].health).toBe(MATCH.health);
  });

  it('never lets fighters pass each other', () => {
    const match = fightAt(120);
    for (let i = 0; i < 120; i += 1) {
      run(match, 1, press({ move: 1, jump: true }));
      expect(match.fighters[1].x - match.fighters[0].x).toBeGreaterThanOrEqual(BODY.width - 1e-6);
    }
  });
});

describe('guard', () => {
  it('stops damage but breaks after two or three blocked punches', () => {
    const match = fightAt(110);
    const events = run(match, 140, press({ move: 1, punch: true }), press({ block: true }));
    const contacts = types(events).filter((type) => type === 'block' || type === 'guardBreak');
    expect(contacts.indexOf('guardBreak')).toBeGreaterThanOrEqual(1); // never on the first
    expect(contacts.indexOf('guardBreak')).toBeLessThanOrEqual(2);
  });

  it('breaks if it is held too long', () => {
    const match = fightAt(400);
    const events = run(match, 400, undefined, press({ block: true }));
    const broken = events.find((event) => event.type === 'guardBreak');
    expect(broken.step / 60).toBeGreaterThan(4);
    expect(broken.step / 60).toBeLessThan(5.5);
  });

  it('leaves the blocker open to a hit when it breaks', () => {
    expect(STUN.guardBreak).toBeGreaterThan(PUNCH.windup + PUNCH.active + PUNCH.recovery);
  });

  it('gives some guard back even if a hit cuts the stun short', () => {
    const match = fightAt(110);
    match.fighters[1].guard = 1;
    run(match, 80, press({ move: 1, punch: true }), (step) => press({ block: step < 20 }));
    expect(match.fighters[1].health).toBeLessThan(MATCH.health);
    expect(match.fighters[1].guard).toBeGreaterThanOrEqual(GUARD.afterBreak);
  });

  it('refills when not blocking', () => {
    const match = fightAt(400);
    run(match, 60, undefined, press({ block: true }));
    expect(match.fighters[1].guard).toBeLessThan(GUARD.max);
    run(match, 120);
    expect(match.fighters[1].guard).toBe(GUARD.max);
  });
});

describe('movement and input', () => {
  it('keeps fighters inside the walls', () => {
    const match = fightAt(300);
    run(match, 300, press({ move: -1 }), press({ move: 1 }));
    expect(match.fighters.map((fighter) => fighter.x)).toEqual([ARENA.wallLeft, ARENA.wallRight]);
  });

  it('remembers a punch pressed just before the last one ends', () => {
    const length = PUNCH.windup + PUNCH.active + PUNCH.recovery;
    const swings = (gap) => {
      const twoPresses = (step) => press({ punch: step === 0 || step === length - gap });
      return types(run(fightAt(400), 80, twoPresses)).filter((type) => type === 'swing').length;
    };
    expect(swings(4)).toBe(2);
    expect(swings(12)).toBe(1);
  });
});
