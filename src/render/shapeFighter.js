// Draws a fighter from simple shapes: a head, a body and limbs. Each pose gives
// points as [forward, up] from the feet, so one set of poses serves both sides.

import { AIR_PUNCH, BODY, PUNCH, STUN } from '../config/balance.js';
import { punchStage } from '../game/fighter.js';

const PUNCH_REACH = BODY.width / 2 + PUNCH.reach;
const AIR_REACH = BODY.width / 2 + AIR_PUNCH.reach;
const LIMB = 17;
const HEAD = 23;

const GUARD_UP = { lean: 2, drop: 0, front: [36, 146], back: [24, 128], frontFoot: [24, 0], backFoot: [-26, 0] };

function poseFor(fighter) {
  const { state, steps } = fighter;
  switch (state) {
    case 'walk': {
      const swing = Math.sin(steps * 0.32) * 28;
      return { ...GUARD_UP, lean: 8 * fighter.walkDirection * fighter.facing, frontFoot: [swing, 0], backFoot: [-swing, 0] };
    }
    case 'jump':
      return { ...GUARD_UP, lean: 8, frontFoot: [24, 34], backFoot: [-20, 18] };
    case 'land':
      return { ...GUARD_UP, drop: 26, front: [34, 110], back: [-24, 100] };
    case 'punch':
      return punchPose(fighter, [PUNCH_REACH, 156], PUNCH);
    case 'airPunch':
      return { ...punchPose(fighter, [AIR_REACH, 56], AIR_PUNCH), frontFoot: [10, 34], backFoot: [-26, 24] };
    case 'block':
    case 'blockStun':
      return { ...GUARD_UP, lean: -8, drop: 8, front: [36, 176], back: [38, 134] };
    case 'hit':
      return { ...GUARD_UP, lean: -30, front: [8, 168], back: [-34, 150], frontFoot: [30, 0], backFoot: [-20, 0] };
    case 'guardBroken':
      return { ...GUARD_UP, lean: -14 + Math.sin(steps * 0.3) * 8, drop: 20, front: [10, 84], back: [-30, 88] };
    case 'win':
      return { ...GUARD_UP, lean: 0, front: [40, 236], back: [-40, 236] };
    default:
      return { ...GUARD_UP, drop: 2 + Math.sin(steps * 0.08) * 2 };
  }
}

// Fist pulled back, thrown to full reach, held, then drawn in again.
function punchPose(fighter, [reach, height], timing) {
  const stage = punchStage(fighter);
  if (stage === 'windup') return { ...GUARD_UP, lean: -14, front: [-34, height], back: [34, 150], frontFoot: [18, 0], backFoot: [-34, 0] };
  const thrown = { ...GUARD_UP, lean: 20, front: [reach, height], back: [-4, 128], frontFoot: [42, 0], backFoot: [-38, 0] };
  if (stage === 'active') return thrown;
  const sinceHit = fighter.steps - timing.windup - timing.active;
  const pull = Math.max(0, 1 - sinceHit / PUNCH.recovery);
  return { ...thrown, lean: 16 * pull, front: [36 + (reach - 36) * pull, height - 20 * (1 - pull)] };
}

export function drawFighter(graphics, fighter, x, feetY, color) {
  const at = ([forward, up]) => ({ x: x + forward * fighter.facing, y: feetY - up });
  const recentlyHit = fighter.state === 'hit' && fighter.steps < 5;
  const bright = recentlyHit ? 0xffffff : color;
  const dim = shade(color, 0.45);

  if (fighter.state === 'ko' && fighter.steps > 0) {
    drawFallen(graphics, fighter, at, bright);
    return;
  }

  const pose = poseFor(fighter);
  const hip = [0, 98 - pose.drop];
  const shoulder = [pose.lean, 164 - pose.drop];

  limb(graphics, at(hip), at(pose.backFoot), LIMB, dim);
  limb(graphics, at(shoulder), at(pose.back), LIMB, dim);
  limb(graphics, at(hip), at(shoulder), 40, bright);
  limb(graphics, at(hip), at(pose.frontFoot), LIMB, bright);
  graphics.fillStyle(bright).fillCircle(...Object.values(at([pose.lean * 1.4, 196 - pose.drop])), HEAD);
  limb(graphics, at(shoulder), at(pose.front), LIMB, bright);
  graphics.fillCircle(...Object.values(at(pose.front)), 13);

  if (fighter.state === 'block' || fighter.state === 'blockStun') drawShield(graphics, fighter, at);
}

function drawFallen(graphics, fighter, at, color) {
  const fall = Math.min(1, fighter.steps / 22);
  const mix = (standing, lying) => at([standing[0] + (lying[0] - standing[0]) * fall, standing[1] + (lying[1] - standing[1]) * fall]);
  limb(graphics, mix([0, 98], [0, 20]), mix([24, 0], [92, 10]), LIMB, color);
  limb(graphics, mix([0, 98], [0, 20]), mix([-20, 164], [-66, 20]), 40, color);
  graphics.fillStyle(color).fillCircle(...Object.values(mix([-30, 196], [-116, 24])), HEAD);
}

// Brighter just after a block, so a blocked punch is clear to see.
function drawShield(graphics, fighter, at) {
  const strength = fighter.state === 'blockStun' ? 1 - (0.4 * fighter.steps) / STUN.block : 0.5;
  graphics.lineStyle(5, 0xffffff, strength);
  graphics.strokePoints([at([44, 210]), at([60, 178]), at([62, 130]), at([48, 92])]);
}

function limb(graphics, from, to, width, color) {
  graphics.lineStyle(width, color).lineBetween(from.x, from.y, to.x, to.y);
  graphics.fillStyle(color).fillCircle(from.x, from.y, width / 2).fillCircle(to.x, to.y, width / 2);
}

function shade(color, amount) {
  const part = (shift) => Math.round(((color >> shift) & 255) * amount) << shift;
  return part(16) | part(8) | part(0);
}
