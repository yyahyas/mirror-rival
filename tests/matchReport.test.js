import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/game/match.js';
import { visibleState } from '../src/game/visible.js';
import { createEnemy } from '../src/mind/enemy.js';
import { createMatchLog } from '../src/mind/matchLog.js';
import { createReport } from '../src/mind/matchReport.js';
import { seededRandom } from './helpers.js';
import { buttonMasher, creatureOfHabit, variedPlayer } from './scriptedPlayers.js';

const guess = (actual, extra = {}) => ({ type: 'guessChecked', actual, correct: false, actedOn: false, ...extra });
const swing = { type: 'swing', side: 0 };
const move = (name, extra = {}) => ({ round: 1, move: name, after: null, correct: false, actedOn: false, ...extra });
const list = (names) => names.map((name) => move(name));

function logOf(events) {
  const log = createMatchLog();
  for (const event of [{ type: 'matchStart' }, { type: 'roundStart', round: 1 }, ...events]) log.react(event);
  return log.moves;
}

// Plays a real match and keeps both the log and every event, in order.
function playAndLog(makePlayer, seed) {
  const player = makePlayer(seededRandom(seed * 2));
  const enemy = createEnemy(seededRandom(seed * 2 + 1));
  const match = createMatch();
  const log = createMatchLog();
  const events = [];
  const announce = (event) => {
    events.push(event);
    log.react(event);
  };
  enemy.startRound(1);
  announce({ type: 'matchStart' });
  announce({ type: 'roundStart', round: 1 });
  while (match.phase !== 'over') {
    let commands = [undefined, undefined];
    if (match.phase === 'fight') {
      const [left, right] = match.fighters.map(visibleState);
      commands = [player(left, right), enemy.decide(right, left)];
      for (const result of enemy.takeNews()) announce({ type: 'guessChecked', ...result });
    }
    for (const event of stepMatch(match, commands)) {
      if (event.type === 'roundStart') enemy.startRound(event.round);
      announce(event);
    }
  }
  return { moves: log.moves, events };
}

describe('the match log', () => {
  it('knows how the last punch went', () => {
    const outcomes = [[], [{ type: 'block', side: 1 }], [{ type: 'hit', side: 1 }]].map((contact) =>
      logOf([swing, guess('PUNCH'), ...contact, guess('JUMP')]).at(-1).after,
    );
    expect(outcomes).toEqual(['a missed punch', 'a blocked punch', 'a landed punch']);
  });

  it('counts the outcome even when it comes before the punch is written down', () => {
    expect(logOf([swing, { type: 'block', side: 1 }, guess('PUNCH'), guess('RETREAT')]).at(-1).after).toBe('a blocked punch');
  });

  it('puts a punch that was cut short before the hit, and the next move after it', () => {
    const moves = logOf([guess('APPROACH'), swing, { type: 'hit', side: 0 }, guess('PUNCH'), guess('JUMP')]);
    expect(moves.map(({ after }) => after)).toEqual([null, 'APPROACH', 'being hit']);
  });

  it('starts fresh each round and each match', () => {
    const moves = logOf([guess('JUMP'), { type: 'roundStart', round: 2 }, guess('BLOCK')]);
    expect(moves.at(-1)).toMatchObject({ round: 2, after: null });
    expect(logOf([guess('JUMP'), { type: 'matchStart' }])).toHaveLength(0);
  });
});

describe('the report', () => {
  it('finds the favourite, the repeated sequence and the habit in the example from the brief', () => {
    const jumps = Array.from({ length: 7 }, () => move('JUMP', { after: 'a blocked punch' }));
    const others = [move('BLOCK', { after: 'a blocked punch' }), move('RETREAT', { after: 'a blocked punch' })];
    const pattern = ['PUNCH', 'APPROACH', 'PUNCH', 'BLOCK', 'PUNCH', 'RETREAT'];
    const rest = list([...pattern, ...pattern, ...pattern]);
    expect(createReport([...jumps, ...others, ...rest]).habit).toEqual({ after: 'a blocked punch', move: 'JUMP', count: 7, chances: 9 });
  });

  it('counts repeats without overlaps and never across rounds', () => {
    const pattern = ['APPROACH', 'PUNCH', 'RETREAT'];
    const twice = list([...pattern, ...pattern]);
    const nextRound = list(pattern).map((entry) => ({ ...entry, round: 2 }));
    expect(createReport([...twice, ...nextRound]).sequence).toEqual({ moves: pattern, count: 3 });
    expect(createReport([...list(['JUMP']), ...list(['BLOCK']).map((entry) => ({ ...entry, round: 2 }))]).sequence).toBeNull();
  });

  it('says nothing when there is too little to go on', () => {
    const report = createReport(list(['PUNCH', 'JUMP', 'PUNCH']));
    expect(report).toMatchObject({ favourite: null, sequence: null, habit: null, fooled: null });
    expect(report.accuracy).toEqual([{ round: 1, correct: 0, total: 3, share: null }]);
    expect(createReport([])).toEqual({ favourite: null, sequence: null, habit: null, fooled: null, accuracy: [] });
  });

  it('does not name a favourite when two moves are level', () => {
    expect(createReport(list(['PUNCH', 'JUMP', 'PUNCH', 'JUMP', 'PUNCH', 'JUMP', 'PUNCH', 'JUMP', 'PUNCH', 'JUMP'])).favourite).toBeNull();
  });

  it('only gives numbers that can be counted again from what happened', () => {
    for (const makePlayer of [creatureOfHabit, buttonMasher, variedPlayer]) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const { moves, events } = playAndLog(makePlayer, seed);
        const report = createReport(moves);
        const checked = events.filter(({ type }) => type === 'guessChecked');
        expect(moves.map((entry) => entry.move)).toEqual(checked.map(({ actual }) => actual));
        expect(report.accuracy.reduce((sum, { total }) => sum + total, 0)).toBe(checked.length);
        expect(report.accuracy.reduce((sum, { correct }) => sum + correct, 0)).toBe(checked.filter(({ correct }) => correct).length);
        if (report.favourite) expect(report.favourite.count).toBe(checked.filter(({ actual }) => actual === report.favourite.move).length);
        if (report.fooled) expect(report.fooled.count).toBe(checked.filter(({ actedOn, correct }) => actedOn && !correct).length);
        const punches = moves.filter(({ after }) => after?.endsWith('punch')).length;
        expect(punches).toBeLessThanOrEqual(events.filter(({ type, side }) => type === 'swing' && side === 0).length);
      }
    }
  });

  it('rarely claims a strong habit for a player who has none', () => {
    const players = 1000;
    let claims = 0;
    for (let seed = 1; seed <= players; seed += 1) {
      const random = seededRandom(seed);
      const names = ['APPROACH', 'RETREAT', 'JUMP', 'PUNCH', 'BLOCK'];
      const moves = Array.from({ length: 90 }, () => names[Math.floor(random() * 5)]).map((name, i, all) => move(name, { after: all[i - 1] ?? null }));
      if (createReport(moves).habit) claims += 1;
    }
    expect(claims / players).toBeLessThan(0.07);
  });
});
