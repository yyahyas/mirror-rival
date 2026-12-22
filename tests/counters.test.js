import { describe, expect, it } from 'vitest';
import { COUNTER, DISTANCE } from '../src/config/balance.js';
import { NO_COMMAND } from '../src/game/fighter.js';
import { visibleState } from '../src/game/visible.js';
import { stepMatch } from '../src/game/match.js';
import { createStrategist } from '../src/mind/strategist.js';
import { createVision } from '../src/mind/vision.js';
import { fightAt, press } from './helpers.js';

const ALWAYS = { confidenceNeeded: 0, counterLimit: 1 };
const EXPECTED_AT = 40;

// What each move looks like from a player who carries it through.
const PLAYER_MOVES = {
  PUNCH: (step) => press({ punch: step === 0 }),
  JUMP: (step, self) => press({ move: 1, jump: step === 0, punch: self.riseSpeed < -9 }),
  APPROACH: (step, self, distance) => press(distance > DISTANCE.near ? { move: 1 } : { punch: true }),
  RETREAT: (step) => press({ move: step < 40 ? -1 : 0 }),
  BLOCK: (step) => press({ block: step < 45 }),
};

// The enemy is sure of `predicted`; the player does `actual`, a little early or late.
function duel(predicted, actual, distance, timingError) {
  const match = fightAt(distance);
  const strategist = createStrategist(() => 0);
  const vision = createVision();
  strategist.consider(0, { move: predicted, confidence: 1 }, EXPECTED_AT, ALWAYS);
  const landed = { byEnemy: 0, byPlayer: 0, guardLost: 0 };

  // Judge the one exchange: stop at the first hit, or when the moment has passed.
  for (let step = 1; step <= EXPECTED_AT + 75 && landed.byEnemy + landed.byPlayer === 0; step += 1) {
    const [player, enemy] = match.fighters.map(visibleState);
    const moveStep = step - EXPECTED_AT - timingError;
    const playerCommand = moveStep < 0 ? NO_COMMAND : PLAYER_MOVES[actual](moveStep, player, enemy.x - player.x);
    const enemyCommand = strategist.decide(step, enemy, vision.look(player)) ?? NO_COMMAND;
    for (const event of stepMatch(match, [playerCommand, enemyCommand])) {
      if (event.type === 'hit') landed[event.side === 0 ? 'byEnemy' : 'byPlayer'] += 1;
      if (event.type === 'block' && event.side === 0) landed.guardLost += 1;
    }
  }
  return landed;
}

function average(predicted, actual, distances) {
  const total = { byEnemy: 0, byPlayer: 0, guardLost: 0 };
  let duels = 0;
  for (const distance of distances) {
    for (let timingError = -12; timingError <= 12; timingError += 4) {
      const landed = duel(predicted, actual, distance, timingError);
      for (const key of Object.keys(total)) total[key] += landed[key];
      duels += 1;
    }
  }
  return Object.fromEntries(Object.entries(total).map(([key, sum]) => [key, sum / duels]));
}

describe('a right guess pays off, even when the timing is a little out', () => {
  it('PUNCH: blocks and punishes', () => {
    const result = average('PUNCH', 'PUNCH', [90, 110, 130, 150]);
    expect(result.byPlayer).toBeLessThan(0.05);
    expect(result.byEnemy).toBeGreaterThan(0.8);
  });

  it('JUMP: stays out of reach, then hits the landing', () => {
    const result = average('JUMP', 'JUMP', [130, 160, 190, 220, 250, 300]);
    expect(result.byPlayer).toBeLessThan(0.15);
    expect(result.byEnemy).toBeGreaterThan(0.7);
  });

  it('APPROACH: punches as the player comes into range', () => {
    // A blind punch loses if the player comes much earlier or later than expected,
    // so this counter is a real gamble. It has to win more often than it loses.
    const result = average('APPROACH', 'APPROACH', [180, 200, 220, 240, 260, 300]);
    expect(result.byEnemy).toBeGreaterThan(result.byPlayer);
  });

  it('BLOCK: wears the guard down', () => {
    const result = average('BLOCK', 'BLOCK', [110, 150, 190]);
    expect(result.guardLost).toBeGreaterThan(0.8);
  });

  it('RETREAT: keeps the pressure on a player who backs away', () => {
    const match = fightAt(200);
    const strategist = createStrategist(() => 0);
    const vision = createVision();
    strategist.consider(0, { move: 'RETREAT', confidence: 1 }, 5, ALWAYS);
    for (let step = 1; step <= 40; step += 1) {
      const [player, enemy] = match.fighters.map(visibleState);
      const enemyCommand = strategist.decide(step, enemy, vision.look(player)) ?? NO_COMMAND;
      stepMatch(match, [press({ move: step >= 5 ? -1 : 0 }), enemyCommand]);
    }
    const [player, enemy] = match.fighters;
    expect(player.x).toBeLessThan(400); // driven back towards the wall
    expect(enemy.x - player.x).toBeLessThanOrEqual(205); // without getting away
  });
});

describe('a wrong guess leaves the enemy open', () => {
  it('stands still for a moment after the counter ends', () => {
    const match = fightAt(400);
    const strategist = createStrategist(() => 0);
    const guess = { move: 'PUNCH', confidence: 1 };
    strategist.consider(0, guess, 12, ALWAYS);
    const commands = [];
    for (let step = 1; step <= 70; step += 1) {
      if (step === 20) strategist.seeResult({ guess, correct: false });
      const [player, enemy] = match.fighters.map(visibleState);
      commands.push(strategist.decide(step, enemy, player));
    }
    expect(commands.filter((command) => command?.block).length).toBe(COUNTER.windowSteps);
    expect(commands.filter((command) => command === NO_COMMAND).length).toBe(COUNTER.hesitateSteps);
  });
});
