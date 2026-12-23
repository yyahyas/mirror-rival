// Rounds, the clock and who wins. Best of three; a tied round is played again.

import { MATCH } from '../config/balance.js';
import { stepCombat } from './combat.js';
import { createFighter, NO_COMMAND, setState } from './fighter.js';

const IDLE_COMMANDS = [NO_COMMAND, NO_COMMAND];
const PRACTICE_HEALING = 0.5; // health per step, far more than punches can take

export function createMatch() {
  const match = { round: 1, wins: [0, 0], results: [] };
  startRound(match);
  return match;
}

// A fight with no clock and no end, for the tutorial.
export function createPractice() {
  return { ...createMatch(), phase: 'fight', isPractice: true };
}

// phase: 'intro' -> 'fight' -> 'roundEnd' -> 'intro' again, or 'over'
function startRound(match) {
  match.phase = 'intro';
  match.phaseSteps = 0;
  match.clock = MATCH.roundSteps;
  match.freeze = 0;
  match.fighters = [createFighter(1), createFighter(-1)];
  match.roundWinner = null; // 0 = left, 1 = right, 'tie'
}

// Advances one step. Commands are [left, right]. Returns the events that happened.
export function stepMatch(match, commands) {
  match.phaseSteps += 1;

  if (match.phase === 'over') return stepCombat(match, IDLE_COMMANDS);

  if (match.phase === 'intro') {
    if (match.phaseSteps < MATCH.introSteps) return [];
    match.phase = 'fight';
    match.phaseSteps = 0;
    return [{ type: 'fight' }];
  }

  if (match.phase === 'roundEnd') {
    const events = stepCombat(match, IDLE_COMMANDS);
    if (match.phaseSteps >= MATCH.roundEndSteps) events.push(finishRound(match));
    return events;
  }

  const frozen = match.freeze > 0;
  const events = stepCombat(match, commands);
  if (match.isPractice) {
    for (const fighter of match.fighters) fighter.health = Math.min(MATCH.health, fighter.health + PRACTICE_HEALING);
    return events;
  }
  if (!frozen) match.clock -= 1; // hit freeze does not use up time

  const [left, right] = match.fighters;
  const knockedOut = left.health === 0 || right.health === 0;
  if (knockedOut || match.clock <= 0) events.push(endRound(match, knockedOut ? 'ko' : 'time'));
  return events;
}

function endRound(match, reason) {
  const [left, right] = match.fighters;
  const winner = left.health === right.health ? 'tie' : left.health > right.health ? 0 : 1;

  match.phase = 'roundEnd';
  match.phaseSteps = 0;
  match.roundWinner = winner;
  if (winner !== 'tie') {
    match.wins[winner] += 1;
    match.results.push({ round: match.round, winner, reason });
  }
  return { type: 'roundEnd', winner, reason };
}

function finishRound(match) {
  if (match.wins.some((wins) => wins >= MATCH.winsNeeded)) {
    match.phase = 'over';
    match.phaseSteps = 0;
    setState(match.fighters[match.roundWinner], 'win');
    return { type: 'matchEnd', winner: match.roundWinner };
  }
  if (match.roundWinner !== 'tie') match.round += 1;
  startRound(match);
  return { type: 'roundStart', round: match.round };
}
