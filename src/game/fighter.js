// One fighter: what it is doing now, and what a command makes it do next.
// Both fighters run this same code. Nothing here knows who is human.

import { AIR_PUNCH, ARENA, GUARD, INPUT, KNOCKBACK, MATCH, MOVE, PUNCH, STUN } from '../config/balance.js';

export const NO_COMMAND = Object.freeze({ move: 0, block: false, jump: false, punch: false });

const FREE_STATES = new Set(['idle', 'walk', 'block']);
const GUARDING_STATES = new Set(['block', 'blockStun']);

export function createFighter(facing) {
  const x = facing > 0 ? ARENA.startLeft : ARENA.startRight;
  return {
    facing, // 1 looks right, -1 looks left; fixed, because fighters cannot swap sides
    x,
    height: 0, // of the feet above the floor
    previousX: x, // for smooth drawing between two steps
    previousHeight: 0,
    airSpeedX: 0,
    airSpeedY: 0,
    slide: 0, // knockback speed
    walkDirection: 0,
    state: 'idle',
    steps: 0, // spent in this state
    stunSteps: 0,
    strikeUsed: false, // one punch can hit only once
    punchWasBlocked: false,
    airPunchUsed: false,
    health: MATCH.health,
    guard: GUARD.max,
    guardRest: 0,
    buffered: { jump: 0, punch: 0 },
  };
}

export function isAirborne(fighter) {
  return fighter.height > 0;
}

export function isGuarding(fighter) {
  if (fighter.state === 'blockStun') return true;
  return fighter.state === 'block' && fighter.steps >= GUARD.raiseSteps;
}

// Which part of a punch is showing: 'windup', 'active', 'recovery' or null.
export function punchStage(fighter) {
  const timing = fighter.state === 'punch' ? PUNCH : fighter.state === 'airPunch' ? AIR_PUNCH : null;
  if (!timing) return null;
  if (fighter.steps < timing.windup) return 'windup';
  if (fighter.steps < timing.windup + timing.active) return 'active';
  return 'recovery';
}

export function setState(fighter, state, stunSteps = 0) {
  // Leaving the stun gives some guard back, even when a hit cuts the stun short.
  if (fighter.state === 'guardBroken') fighter.guard = GUARD.afterBreak;
  fighter.state = state;
  fighter.steps = 0;
  fighter.stunSteps = stunSteps;
}

// Presses are remembered even during hit freeze, so none are lost.
export function rememberPresses(fighter, command) {
  if (command.jump) fighter.buffered.jump = INPUT.bufferSteps;
  if (command.punch) fighter.buffered.punch = INPUT.bufferSteps;
}

export function stepFighter(fighter, command, emit) {
  fighter.steps += 1;

  if (hasFinishedState(fighter)) setState(fighter, isAirborne(fighter) ? 'jump' : 'idle');
  if (FREE_STATES.has(fighter.state)) startAction(fighter, command, emit);
  else if (fighter.state === 'jump') startAirPunch(fighter, emit);

  move(fighter, emit);
  updateGuard(fighter, emit);

  fighter.buffered.jump = Math.max(0, fighter.buffered.jump - 1);
  fighter.buffered.punch = Math.max(0, fighter.buffered.punch - 1);
}

function hasFinishedState(fighter) {
  switch (fighter.state) {
    case 'punch': {
      const extra = fighter.punchWasBlocked ? PUNCH.blockedExtra : 0;
      return fighter.steps >= PUNCH.windup + PUNCH.active + PUNCH.recovery + extra;
    }
    case 'hit':
      return fighter.steps >= fighter.stunSteps && !isAirborne(fighter);
    case 'land':
    case 'blockStun':
    case 'guardBroken':
      return fighter.steps >= fighter.stunSteps;
    default:
      return false;
  }
}

function startAction(fighter, command, emit) {
  if (fighter.buffered.punch > 0) {
    fighter.buffered.punch = 0;
    fighter.strikeUsed = false;
    fighter.punchWasBlocked = false;
    setState(fighter, 'punch');
    emit('swing', fighter);
  } else if (fighter.buffered.jump > 0) {
    fighter.buffered.jump = 0;
    fighter.airPunchUsed = false;
    fighter.airSpeedX = command.move * MOVE.airSpeed;
    fighter.airSpeedY = MOVE.jumpSpeed;
    setState(fighter, 'jump');
    emit('jump', fighter);
  } else if (command.block) {
    if (fighter.state !== 'block') setState(fighter, 'block');
  } else if (command.move !== 0) {
    if (fighter.state !== 'walk' || fighter.walkDirection !== command.move) setState(fighter, 'walk');
    fighter.walkDirection = command.move;
  } else if (fighter.state !== 'idle') {
    setState(fighter, 'idle');
  }
}

function startAirPunch(fighter, emit) {
  if (fighter.buffered.punch === 0 || fighter.airPunchUsed) return;
  fighter.buffered.punch = 0;
  fighter.airPunchUsed = true;
  fighter.strikeUsed = false;
  setState(fighter, 'airPunch');
  emit('swing', fighter);
}

function move(fighter, emit) {
  if (fighter.state === 'walk') fighter.x += fighter.walkDirection * MOVE.walkSpeed;

  fighter.x += fighter.slide;
  fighter.slide *= KNOCKBACK.fade;
  if (Math.abs(fighter.slide) < 0.05) fighter.slide = 0;

  if (!isAirborne(fighter) && fighter.airSpeedY <= 0) return;
  fighter.x += fighter.airSpeedX;
  fighter.height += fighter.airSpeedY;
  fighter.airSpeedY -= MOVE.gravity;
  if (fighter.height > 0) return;

  fighter.height = 0;
  fighter.airSpeedX = 0;
  fighter.airSpeedY = 0;
  emit('land', fighter);
  if (fighter.state === 'jump' || fighter.state === 'airPunch') {
    setState(fighter, 'land', fighter.airPunchUsed ? AIR_PUNCH.landingSteps : MOVE.landingSteps);
  }
}

function updateGuard(fighter, emit) {
  if (GUARDING_STATES.has(fighter.state)) {
    fighter.guardRest = GUARD.refillDelay;
    if (fighter.state === 'block') fighter.guard -= GUARD.holdDrain;
    if (fighter.guard <= 0) breakGuard(fighter, emit);
  } else if (fighter.state !== 'guardBroken') {
    fighter.guardRest = Math.max(0, fighter.guardRest - 1);
    if (fighter.guardRest === 0) fighter.guard = Math.min(GUARD.max, fighter.guard + GUARD.refill);
  }
}

export function breakGuard(fighter, emit) {
  fighter.guard = 0;
  setState(fighter, 'guardBroken', STUN.guardBreak);
  emit('guardBreak', fighter);
}
