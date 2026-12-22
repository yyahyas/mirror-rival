// One step of the fight between two fighters: act, keep apart, then check hits.

import { AIR_PUNCH, ARENA, BODY, FREEZE, GUARD, KNOCKBACK, PUNCH, STUN } from '../config/balance.js';
import { breakGuard, isAirborne, isGuarding, punchStage, rememberPresses, setState, stepFighter } from './fighter.js';

// `fight` is { fighters: [left, right], freeze }. Returns the events that happened.
export function stepCombat(fight, commands) {
  const events = [];
  const emit = (type, fighter) => events.push({ type, side: fight.fighters.indexOf(fighter), x: fighter.x, height: fighter.height });
  const [left, right] = fight.fighters;

  fight.fighters.forEach((fighter, side) => {
    fighter.previousX = fighter.x;
    fighter.previousHeight = fighter.height;
    rememberPresses(fighter, commands[side]);
  });

  if (fight.freeze > 0) {
    fight.freeze -= 1;
    return events;
  }

  fight.fighters.forEach((fighter, side) => stepFighter(fighter, commands[side], emit));
  keepApart(left, right);

  // Decide both hits before applying either, so two punches at once trade fairly.
  const leftLands = strikeLands(left, right);
  const rightLands = strikeLands(right, left);
  if (leftLands) applyStrike(fight, left, right, emit);
  if (rightLands) applyStrike(fight, right, left, emit);
  return events;
}

function keepApart(left, right) {
  clampToWalls(left);
  clampToWalls(right);
  const overlap = BODY.width - (right.x - left.x);
  if (overlap <= 0) return;

  left.x -= overlap / 2;
  right.x += overlap / 2;
  clampToWalls(left);
  clampToWalls(right);
  // If one fighter was against the wall, the other gives way fully.
  if (right.x - left.x < BODY.width) {
    if (left.x <= ARENA.wallLeft) right.x = left.x + BODY.width;
    else left.x = right.x - BODY.width;
  }
}

function clampToWalls(fighter) {
  fighter.x = Math.min(ARENA.wallRight, Math.max(ARENA.wallLeft, fighter.x));
}

function strikeLands(attacker, defender) {
  if (attacker.strikeUsed || punchStage(attacker) !== 'active' || defender.state === 'ko') return false;
  const punch = attacker.state === 'airPunch' ? AIR_PUNCH : PUNCH;

  const gap = Math.abs(defender.x - attacker.x) - BODY.width;
  const low = attacker.height + punch.low;
  const high = attacker.height + punch.high;
  return gap <= punch.reach && high >= defender.height && low <= defender.height + BODY.height;
}

function applyStrike(fight, attacker, defender, emit) {
  attacker.strikeUsed = true;

  if (isGuarding(defender)) {
    attacker.punchWasBlocked = true;
    defender.guard -= GUARD.punchCost;
    if (defender.guard <= 0) {
      breakGuard(defender, emit);
      pushBack(attacker, defender, KNOCKBACK.guardBreak);
      fight.freeze = Math.max(fight.freeze, FREEZE.guardBreak);
    } else {
      setState(defender, 'blockStun', STUN.block);
      emit('block', defender);
      pushBack(attacker, defender, KNOCKBACK.block);
      fight.freeze = Math.max(fight.freeze, FREEZE.block);
    }
    return;
  }

  const punch = attacker.state === 'airPunch' ? AIR_PUNCH : PUNCH;
  defender.health = Math.max(0, defender.health - punch.damage);
  if (isAirborne(defender)) {
    defender.airSpeedX = 0;
    defender.airSpeedY = KNOCKBACK.airPop;
  }
  pushBack(attacker, defender, punch.knockback);

  if (defender.health === 0) {
    setState(defender, 'ko');
    emit('ko', defender);
    fight.freeze = Math.max(fight.freeze, FREEZE.ko);
  } else {
    setState(defender, 'hit', punch.stun);
    emit('hit', defender);
    fight.freeze = Math.max(fight.freeze, FREEZE.hit);
  }
}

// Push the defender away. Against the wall the attacker slides back instead, so
// a cornered fighter always gets some room again.
function pushBack(attacker, defender, distance) {
  const speed = distance * (1 - KNOCKBACK.fade); // fades to a total of `distance`
  const cornered = defender.x <= ARENA.wallLeft || defender.x >= ARENA.wallRight;
  if (cornered) attacker.slide = -attacker.facing * speed;
  else defender.slide = attacker.facing * speed;
}
