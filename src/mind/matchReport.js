// Turns the match log into the few facts worth telling the player. Every number
// is a plain count, and a claim with too little behind it is left out.

import { MOVES } from './moves.js';

// The least evidence needed before saying something.
const ENOUGH = { moves: 10, repeats: 3, chances: 5, habitShare: 0.5, guesses: 6, trusted: 3 };
const LONGEST_SEQUENCE = 4;
// How much proof a habit needs. At this level about 1 in 20 players who move
// completely at random would still be told they have one.
const CAUTION = 2.6;

export function createReport(moves) {
  return {
    favourite: findFavourite(moves),
    sequence: findSequence(moves),
    habit: findHabit(moves),
    accuracy: accuracyByRound(moves),
    fooled: countFooled(moves),
  };
}

// (Map.groupBy does this too, but iPhones only have it since iOS 17.4.)
function groupBy(entries, keyOf) {
  const groups = new Map();
  for (const entry of entries) {
    const key = keyOf(entry);
    if (groups.has(key)) groups.get(key).push(entry);
    else groups.set(key, [entry]);
  }
  return groups;
}

// The most used move, unless two are level. { move, count, total }
function findFavourite(moves) {
  if (moves.length < ENOUGH.moves) return null;
  const [first, second] = MOVES.map((move) => ({ move, count: moves.filter((entry) => entry.move === move).length })).sort(
    (a, b) => b.count - a.count,
  );
  return first.count > second.count ? { ...first, total: moves.length } : null;
}

// The run of moves repeated most, counting only repeats that do not overlap and
// never across two rounds. A longer run says more, so it needs fewer repeats to
// win. { moves, count }
function findSequence(moves) {
  const rounds = groupBy(moves, ({ round }) => round);
  let best = null;
  for (let length = 2; length <= LONGEST_SEQUENCE; length += 1) {
    const found = new Map(); // sequence -> { count, freeFrom } within one round
    for (const [round, entries] of rounds) {
      const names = entries.map(({ move }) => move);
      for (let start = 0; start + length <= names.length; start += 1) {
        const run = names.slice(start, start + length);
        if (new Set(run).size === 1) continue; // "punch, punch" is a favourite, not a sequence
        const key = run.join(' ');
        const seen = found.get(key) ?? { moves: run, count: 0, round: null, freeFrom: 0 };
        if (seen.round === round && start < seen.freeFrom) continue;
        found.set(key, { moves: run, count: seen.count + 1, round, freeFrom: start + length });
      }
    }
    for (const { moves: run, count } of found.values()) {
      const weight = count * (length - 1);
      if (count >= ENOUGH.repeats && weight > (best?.weight ?? 0)) best = { moves: run, count, weight };
    }
  }
  return best && { moves: best.moves, count: best.count };
}

// "After a blocked punch you jumped 7 of 9 times." Picks the habit that is most
// unlike how the player usually moves. { after, move, count, chances }
function findHabit(moves) {
  const usual = (move) => moves.filter((entry) => entry.move === move).length / moves.length;
  let best = null;
  for (const [after, entries] of groupBy(moves, (entry) => entry.after)) {
    if (after === null || entries.length < ENOUGH.chances) continue;
    for (const move of MOVES) {
      const count = entries.filter((entry) => entry.move === move).length;
      if (count / entries.length < ENOUGH.habitShare) continue;
      const strength = cautiousShare(count, entries.length) - usual(move);
      if (strength > 0 && strength > (best?.strength ?? 0)) best = { after, move, count, chances: entries.length, strength };
    }
  }
  return best && { after: best.after, move: best.move, count: best.count, chances: best.chances };
}

// The share we can be fairly sure of: the low end of the likely range (Wilson
// interval). 4 of 5 counts for less than 16 of 20, because it could more easily
// be luck.
function cautiousShare(count, chances) {
  const share = count / chances;
  const spread = CAUTION * Math.sqrt((share * (1 - share) + CAUTION ** 2 / (4 * chances)) / chances);
  return (share + CAUTION ** 2 / (2 * chances) - spread) / (1 + CAUTION ** 2 / chances);
}

// One entry per round played: { round, correct, total, share }, with a share of
// null if there were too few guesses to judge.
function accuracyByRound(moves) {
  return [...groupBy(moves, ({ round }) => round)].map(([round, entries]) => {
    const correct = entries.filter((entry) => entry.correct).length;
    const total = entries.length;
    return { round, correct, total, share: total >= ENOUGH.guesses ? correct / total : null };
  });
}

// Of the guesses the shadow trusted enough to act on, how many were wrong.
function countFooled(moves) {
  const trusted = moves.filter((entry) => entry.actedOn);
  if (trusted.length < ENOUGH.trusted) return null;
  return { count: trusted.filter((entry) => !entry.correct).length, total: trusted.length };
}
