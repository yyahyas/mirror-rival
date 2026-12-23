// Key poses for every animation, and how to move between them.
//
// Hands and feet are given as positions, so a punch travels in a straight line
// and planted feet stay planted. "near" is the side facing the viewer.

import { AIR_PUNCH, BODY, MOVE, PUNCH } from '../config/balance.js';

const { abs, sin, cos, PI, max, min } = Math;

const PUNCH_X = BODY.width / 2 + PUNCH.reach; // the drawn fist reaches exactly as far as the hit
const AIR_PUNCH_X = BODY.width / 2 + AIR_PUNCH.reach;
const STRIDE = 29; // half a step's length; long enough that planted feet do not slide
const STRIDE_STEPS = (4 * STRIDE) / MOVE.walkSpeed;

const FIGHTING_STANCE = {
  hipX: -3,
  hipY: 95,
  lean: 0.13,
  head: -0.04,
  twist: -0.35,
  nearHandX: 21,
  nearHandY: 143,
  farHandX: 41,
  farHandY: 149,
  nearFootX: -29,
  nearFootY: 0,
  nearFootAngle: 0.22,
  farFootX: 27,
  farFootY: 0,
  farFootAngle: 0,
};

const pose = (changes) => ({ ...FIGHTING_STANCE, ...changes });

// Standing upright with the arms down, used on the title screen.
export const CALM = pose({
  hipX: 0, hipY: 103, lean: 0.02, head: 0, twist: 0.1,
  nearHandX: -3, nearHandY: 85, farHandX: 9, farHandY: 86,
  nearFootX: -13, nearFootAngle: 0, farFootX: 11,
});

export const HAND_ON_GLASS = pose({
  hipX: 8, hipY: 100, lean: 0.16, head: 0.06, twist: -0.8,
  nearHandX: 2, nearHandY: 85, farHandX: 80, farHandY: 160,
  nearFootX: -20, farFootX: 24,
});

const WINDUP = pose({
  hipX: -15, hipY: 89, lean: -0.1, head: 0.12, twist: 0.9,
  nearHandX: 31, nearHandY: 134, farHandX: -26, farHandY: 137,
  nearFootX: -34, nearFootAngle: 0, farFootX: 24, farFootAngle: -0.1,
});

const STRIKE = pose({
  hipX: 23, hipY: 88, lean: 0.4, head: -0.24, twist: -1,
  nearHandX: 2, nearHandY: 122, farHandX: PUNCH_X, farHandY: 153,
  nearFootX: -40, nearFootAngle: 0.75, farFootX: 45,
});

const FOLLOW_THROUGH = { ...STRIKE, hipX: 27, hipY: 85, lean: 0.48, farHandX: PUNCH_X - 4, farHandY: 143 };

const AIR_WINDUP = pose({
  hipX: 0, hipY: 104, lean: 0.05, head: 0.1, twist: 0.9,
  nearHandX: 34, nearHandY: 132, farHandX: -20, farHandY: 176,
  nearFootX: -26, nearFootY: 30, nearFootAngle: 0.7, farFootX: 14, farFootY: 42, farFootAngle: 0.2,
});

const AIR_STRIKE = pose({
  hipX: 14, hipY: 106, lean: 0.86, head: -0.5, twist: -1,
  nearHandX: -4, nearHandY: 108, farHandX: AIR_PUNCH_X, farHandY: 76,
  nearFootX: -44, nearFootY: 46, nearFootAngle: 0.9, farFootX: 4, farFootY: 34, farFootAngle: 0.5,
});

const BLOCKING = pose({
  hipX: -8, hipY: 89, lean: -0.06, head: 0.2, twist: 0,
  nearHandX: 31, nearHandY: 164, farHandX: 39, farHandY: 150,
  nearFootX: -33, farFootX: 25,
});

const PUSHED = { ...BLOCKING, hipX: -21, hipY: 85, lean: -0.24, nearHandX: 20, farHandX: 27, nearFootX: -42 };

const STRUCK = pose({
  hipX: -15, hipY: 91, lean: -0.52, head: -0.62, twist: 0.7,
  nearHandX: -44, nearHandY: 128, farHandX: 30, farHandY: 168,
  nearFootX: -37, nearFootAngle: 0, farFootX: 31, farFootY: 9, farFootAngle: -0.4,
});

const GUARD_BURST = pose({
  hipX: -20, hipY: 92, lean: -0.42, head: -0.5, twist: 0.2,
  nearHandX: -76, nearHandY: 150, farHandX: 40, farHandY: 200,
  nearFootX: -44, nearFootAngle: 0, farFootX: 22, farFootY: 6, farFootAngle: -0.3,
});

const DAZED = pose({
  hipX: -6, hipY: 84, lean: 0.24, head: 0.5, twist: 0,
  nearHandX: 6, nearHandY: 78, farHandX: 27, farHandY: 82,
  nearFootX: -31, farFootX: 29,
});

const CROUCH = pose({
  hipX: -3, hipY: 68, lean: 0.42, head: -0.25, twist: 0.2,
  nearHandX: -20, nearHandY: 82, farHandX: 40, farHandY: 96,
  nearFootX: -35, farFootX: 31,
});

const RISING = pose({
  hipX: 2, hipY: 104, lean: 0.12, head: -0.16,
  nearHandX: -34, nearHandY: 118, farHandX: 42, farHandY: 178,
  nearFootX: -17, nearFootY: 2, nearFootAngle: 1, farFootX: 12, farFootY: 22, farFootAngle: 0.5,
});

const TUCKED = pose({
  hipX: 0, hipY: 102, lean: 0.3, head: -0.1,
  nearHandX: 14, nearHandY: 130, farHandX: 44, farHandY: 144,
  nearFootX: -24, nearFootY: 38, nearFootAngle: 0.8, farFootX: 20, farFootY: 48, farFootAngle: 0.2,
});

const FALLING = pose({
  hipX: 0, hipY: 104, lean: 0.08, head: 0.18,
  nearHandX: -46, nearHandY: 132, farHandX: 50, farHandY: 160,
  nearFootX: -20, nearFootY: 16, nearFootAngle: 0.5, farFootX: 24, farFootY: 8, farFootAngle: 0.1,
});

const VICTORY = pose({
  hipX: 0, hipY: 103, lean: -0.08, head: -0.16, twist: 0.4,
  nearHandX: 12, nearHandY: 233, farHandX: 20, farHandY: 106,
  nearFootX: -20, nearFootAngle: 0, farFootX: 18,
});

const LIFTED = { ...STRUCK, hipX: -24, hipY: 98, lean: -0.95, head: -0.5, nearHandX: -52, nearHandY: 170, farHandX: 6, farHandY: 178, nearFootX: 2, nearFootY: 14, farFootX: 42, farFootY: 34 };
const FLOORED = {
  hipX: -44, hipY: 14, lean: -1.6, head: -0.1, twist: 0,
  nearHandX: -76, nearHandY: 6, farHandX: -118, farHandY: 46,
  nearFootX: 38, nearFootY: 2, nearFootAngle: -1.1, farFootX: 28, farFootY: 26, farFootAngle: -0.8,
};
const RESTING = { ...FLOORED, hipY: 12, farHandX: -92, farHandY: 5, farFootX: 46, farFootY: 3, farFootAngle: -1.2 };

const FALL = [[0, STRUCK], [8, LIFTED], [24, FLOORED], [30, { ...FLOORED, hipY: 27, lean: -1.48, farFootY: 40 }], [38, FLOORED], [54, RESTING]];

const NUMBERS = Object.keys(FIGHTING_STANCE);

export function blendPoses(from, to, amount) {
  const result = {};
  for (const name of NUMBERS) result[name] = from[name] + (to[name] - from[name]) * amount;
  return result;
}

const smooth = (t) => t * t * (3 - 2 * t);
const part = (value, start, end) => min(1, max(0, (value - start) / (end - start)));

// Plays a list of [step, pose] entries.
function follow(track, steps) {
  const next = track.findIndex(([at]) => at > steps);
  if (next === -1) return track.at(-1)[1];
  const [startAt, from] = track[next - 1];
  const [endAt, to] = track[next];
  return blendPoses(from, to, smooth(part(steps, startAt, endAt)));
}

// Which arm strikes changes from punch to punch, so swap the two sides.
function swapArms(original) {
  return {
    ...original,
    twist: -original.twist,
    nearHandX: original.farHandX,
    nearHandY: original.farHandY,
    farHandX: original.nearHandX,
    farHandY: original.nearHandY,
  };
}

// The pose a fighter should be moving towards. `steps` counts from the start of
// the state, `time` is in seconds, and `mood` lets a scene ask for something the
// rules do not have: 'win' or 'fooled'.
export function targetPose({ state, steps, stage, walkDirection, riseSpeed, stunSteps, usesNearArm, mood }, time) {
  switch (state) {
    case 'walk':
      return walking(steps, walkDirection);
    case 'jump':
      return riseSpeed > 0
        ? blendPoses(TUCKED, RISING, part(riseSpeed, 5, 17))
        : blendPoses(TUCKED, FALLING, part(-riseSpeed, 3, 14));
    case 'land':
      return blendPoses(CROUCH, FIGHTING_STANCE, smooth(part(steps, 3, 16)));
    case 'punch': {
      const strike = punching(steps);
      return usesNearArm ? swapArms(strike) : strike;
    }
    case 'airPunch':
      if (stage === 'windup') return AIR_WINDUP;
      return stage === 'active' ? AIR_STRIKE : blendPoses(AIR_STRIKE, FALLING, part(steps, 13, 24));
    case 'block':
      return shifted(BLOCKING, { hipY: sin(time * 5) * 0.8 });
    case 'blockStun':
      return blendPoses(PUSHED, BLOCKING, smooth(part(steps, 2, stunSteps)));
    case 'hit':
      return blendPoses(STRUCK, FIGHTING_STANCE, smooth(part(steps, stunSteps * 0.45, stunSteps)));
    case 'guardBroken':
      if (steps < 9) return GUARD_BURST;
      return shifted(DAZED, { hipX: sin(time * 6) * 7, lean: sin(time * 6 + 0.6) * 0.09, head: sin(time * 6 + 1.2) * 0.16 });
    case 'ko':
      return follow(FALL, steps);
    default:
      if (mood === 'win' || state === 'win') return shifted(VICTORY, { hipY: -abs(sin(time * 5)) * 4, nearHandY: abs(sin(time * 5)) * 8 });
      if (mood === 'fooled') return shifted(DAZED, { hipY: 8, head: sin(time * 26) * 0.2, twist: sin(time * 13) * 0.3 });
      return standing(time);
  }
}

function shifted(base, changes) {
  const result = { ...base };
  for (const [name, change] of Object.entries(changes)) result[name] += change;
  return result;
}

// Breathing: the body leads and the hands follow a little later.
export function standing(time, base = FIGHTING_STANCE) {
  const body = sin(time * 4.2);
  const hands = sin(time * 4.2 - 0.7);
  return shifted(base, {
    hipX: sin(time * 2.1) * 1.5,
    hipY: body * 2.2,
    lean: body * 0.012,
    nearHandY: hands * 3.2,
    farHandY: hands * 3.6,
    farHandX: sin(time * 2.1 + 0.5) * 2,
  });
}

// How many times a foot has landed since a walk began. The sounds use this.
export function footfallsBy(steps) {
  return Math.floor(steps / (STRIDE_STEPS / 2));
}

function walking(steps, direction) {
  const cycle = (steps / STRIDE_STEPS) % 1;
  const near = stepping(cycle, direction);
  const far = stepping((cycle + 0.5) % 1, direction);
  const bounce = abs(cos(cycle * 2 * PI));
  return pose({
    hipX: direction * 4,
    hipY: 93 + bounce * 4,
    lean: 0.1 + direction * 0.09,
    twist: -0.35 + sin(cycle * 2 * PI) * 0.35,
    nearHandY: 141 + bounce * 3,
    farHandY: 147 + bounce * 3,
    nearFootX: near.x - 2,
    nearFootY: near.y,
    nearFootAngle: near.angle,
    farFootX: far.x + 2,
    farFootY: far.y,
    farFootAngle: far.angle,
  });
}

// Half the cycle the foot is planted and slides back under the body; the other
// half it lifts and swings forward.
function stepping(cycle, direction) {
  if (cycle < 0.5) return { x: direction * STRIDE * (1 - cycle * 4), y: 0, angle: 0.25 * part(cycle, 0.3, 0.5) };
  const swing = (cycle - 0.5) * 2;
  return { x: direction * STRIDE * (smooth(swing) * 2 - 1), y: sin(swing * PI) * 15, angle: 0.5 * sin(swing * PI) * direction };
}

function punching(steps) {
  const { windup, active, recovery } = PUNCH;
  if (steps < windup) return blendPoses(FIGHTING_STANCE, WINDUP, smooth(part(steps, 0, windup - 2)));
  if (steps < windup + active) return STRIKE;
  const after = steps - windup - active;
  if (after < 7) return blendPoses(STRIKE, FOLLOW_THROUGH, smooth(part(after, 0, 5)));
  return blendPoses(FOLLOW_THROUGH, FIGHTING_STANCE, smooth(part(after, 7, recovery)));
}

// How quickly the body moves to a new pose, per second. Strikes and impacts snap;
// everything else flows.
export function blendSpeed(state, stage) {
  if (stage === 'active') return 150;
  if (state === 'hit' || state === 'blockStun' || state === 'ko') return 70;
  if (stage === 'windup') return 40;
  if (state === 'walk') return 26;
  return state === 'guardBroken' ? 30 : 17;
}
