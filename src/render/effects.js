// What the player sees when something happens in the fight. Each event from the
// rules becomes sparks, glass, shake or light. Nothing here affects the result.

import Phaser from 'phaser';
import { ARENA, BODY } from '../config/balance.js';
import { ENEMY_LOOK, PLAYER_LOOK } from '../config/theme.js';
import { WORLD_ATLAS, WORLD_SCALE } from './worldArt.js';

const WHITE = 0xffffff;
const GLASS = 0xbcc8ff;
const EDGES = [PLAYER_LOOK.edge, ENEMY_LOOK.edge];
const { random, PI, cos, sin } = Math;
const between = (low, high) => low + random() * (high - low);

export function createEffects(scene, { layer, particles, rig, quality, settings }) {
  // Rings and swipes are few and large, so they get images of their own.
  const pulses = Array.from({ length: 6 }, () => addPulse('ring'));
  const swipes = [addPulse('swipe'), addPulse('swipe')];

  function addPulse(frame) {
    const image = scene.add.image(0, 0, WORLD_ATLAS, frame).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    layer.add(image);
    return { image, age: 1, life: 1 };
  }

  const count = (amount) => Math.max(1, Math.round(amount * quality.particleShare * (settings.reducedEffects ? 0.5 : 1)));
  const shake = (amount) => !settings.reducedEffects && rig.shake(amount);

  function burst(x, y, { amount, tint, speed, away = 0, spread = PI, life = 0.36 }) {
    for (let i = count(amount); i > 0; i -= 1) {
      const angle = (away >= 0 ? 0 : PI) + between(-spread, spread) / 2;
      const pace = between(speed * 0.3, speed);
      particles.spawn({
        frame: 'spark', x, y, vx: cos(angle) * pace, vy: sin(angle) * pace, life: between(life * 0.5, life),
        size: [between(0.7, 1.5), 0.2], tint: random() < 0.4 ? WHITE : tint, drag: 4, gravity: 500, isGlowing: true, facesTravel: true,
      });
    }
  }

  function glass(x, y, amount, tint, speed) {
    for (let i = count(amount); i > 0; i -= 1) {
      const angle = between(-PI, 0.3);
      const pace = between(speed * 0.25, speed);
      particles.spawn({
        frame: `splinter-${Math.floor(random() * 3)}`, x: x + between(-18, 18), y: y + between(-50, 50), vx: cos(angle) * pace, vy: sin(angle) * pace,
        life: between(0.5, 1.1), size: [between(0.5, 1.4), 0.3], tint: random() < 0.5 ? GLASS : tint, gravity: 1300, spin: between(-14, 14), angle: between(0, PI),
      });
    }
  }

  function dust(x, amount) {
    for (let i = count(amount); i > 0; i -= 1) {
      const side = i % 2 ? 1 : -1;
      particles.spawn({
        frame: 'puff', x: x + side * between(4, 22), y: ARENA.floorY - 4, vx: side * between(30, 130), vy: between(-34, -6),
        life: between(0.3, 0.6), size: [0.3, between(0.7, 1.1)], tint: 0x8a96d8, alpha: 0.3, drag: 4,
      });
    }
  }

  function pulse({ x, y, from, to, life, tint, alpha = 0.9 }) {
    const slot = pulses.reduce((oldest, item) => (item.age / item.life > oldest.age / oldest.life ? item : oldest));
    Object.assign(slot, { x, y, from, to, life, alpha, age: 0 });
    slot.image.setTint(tint).setVisible(true).setPosition(x, y);
  }

  // Where the fist met the body, worked out from both fighters.
  function contactPoint(fighters, struckSide) {
    const struck = fighters[struckSide];
    const striker = fighters[1 - struckSide];
    const isFromAir = striker.state === 'airPunch';
    const towards = Math.sign(striker.x - struck.x);
    const y = ARENA.floorY - striker.height - (isFromAir ? 76 : 152);
    return { x: struck.x + towards * 20, y: Math.min(ARENA.floorY - struck.height - 60, y), away: -towards };
  }

  return {
    react(event, fighters) {
      const { type, side } = event;
      const isContact = type === 'hit' || type === 'ko' || type === 'block' || type === 'guardBreak';
      const { x, y, away } = isContact ? contactPoint(fighters, side) : event;
      const attackerColor = EDGES[1 - side];

      if (type === 'hit') {
        burst(x, y, { amount: 16, tint: attackerColor, speed: 900, away, spread: 1.9 });
        pulse({ x, y, from: 0.15, to: 0.95, life: 0.2, tint: attackerColor });
        shake(0.42);
      }
      if (type === 'ko') {
        burst(x, y, { amount: 34, tint: attackerColor, speed: 1300, life: 0.7 });
        glass(x, y, 22, attackerColor, 900);
        pulse({ x, y, from: 0.2, to: 2.6, life: 0.5, tint: GLASS, alpha: 0.55 });
        pulse({ x, y, from: 0.1, to: 1.5, life: 0.7, tint: attackerColor });
        shake(0.95);
      }
      if (type === 'block') {
        burst(x, y, { amount: 8, tint: GLASS, speed: 520, away: -away, spread: 2.4, life: 0.22 });
        pulse({ x, y, from: 0.3, to: 0.7, life: 0.16, tint: GLASS, alpha: 0.6 });
        shake(0.2);
      }
      if (type === 'guardBreak') {
        glass(fighters[side].x, ARENA.floorY - BODY.height * 0.6, 26, EDGES[side], 760);
        pulse({ x: fighters[side].x, y: ARENA.floorY - BODY.height * 0.6, from: 0.4, to: 1.9, life: 0.36, tint: GLASS });
        shake(0.6);
      }
      if (type === 'jump') dust(event.x, 5);
      if (type === 'land') dust(event.x, 8);
    },

    // The streak behind a fist while a punch is out.
    swipe(side, view, stage, isAirPunch) {
      if (stage !== 'active' || swipes[side].isShown === true) {
        if (stage !== 'active') swipes[side].isShown = false;
        return;
      }
      const slot = swipes[side];
      Object.assign(slot, { isShown: true, age: 0, life: 0.17, alpha: 0.85 });
      slot.image
        .setTint(EDGES[side])
        .setVisible(true)
        .setPosition(view.x + view.facing * (isAirPunch ? 62 : 58), view.feetY - (isAirPunch ? 104 : 153))
        .setRotation(isAirPunch ? view.facing * 0.72 : 0);
      slot.flip = view.facing;
    },

    // Smoke that trails from the shadow, thicker while it is unsure or moving.
    smoke(view, amount) {
      if (random() > amount * quality.particleShare) return;
      const { x, y } = view.pointOnBody();
      particles.spawn({
        frame: 'puff', x, y, vx: -view.facing * between(-20, 90), vy: between(-85, -20), life: between(0.5, 1.1),
        size: [0.35, between(0.9, 1.5)], tint: random() < 0.35 ? ENEMY_LOOK.edge : ENEMY_LOOK.glow, alpha: 0.2, drag: 1, spin: between(-1, 1), isGlowing: true,
      });
    },

    glass,

    update(seconds) {
      for (const slot of [...pulses, ...swipes]) {
        if (!slot.image.visible) continue;
        slot.age += seconds;
        const t = slot.age / slot.life;
        if (t >= 1) {
          slot.image.setVisible(false);
          continue;
        }
        const isSwipe = swipes.includes(slot);
        if (isSwipe) slot.image.setScale(((0.7 + t * 0.3) * slot.flip) / WORLD_SCALE, (1.25 * (1 - t * 0.7)) / WORLD_SCALE);
        else slot.image.setScale((slot.from + (slot.to - slot.from) * (1 - (1 - t) ** 3)) / WORLD_SCALE);
        slot.image.setAlpha(slot.alpha * (1 - t));
      }
      particles.update(seconds);
    },
  };
}

