// One pool of reusable images for every small effect: sparks, glass, smoke and
// dust. Nothing is created during a fight, so there are no pauses to clean up.

import Phaser from 'phaser';
import { WORLD_ATLAS, WORLD_SCALE } from './worldArt.js';

const POOL_SIZE = 170;

export function createParticles(scene, layer) {
  const free = [];
  const alive = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    const image = scene.add.image(0, 0, WORLD_ATLAS, 'spark').setVisible(false);
    layer.add(image);
    free.push({ image });
  }

  return {
    // options: frame, x, y, vx, vy, life (seconds), size [from, to], alpha, tint,
    // gravity, drag, spin, angle, isGlowing, facesTravel
    spawn(options) {
      const particle = free.pop();
      if (!particle) return; // busy moment: skipping a spark is invisible
      Object.assign(particle, { gravity: 0, drag: 0, spin: 0, angle: 0, alpha: 1, facesTravel: false, ...options, age: 0 });
      particle.image
        .setFrame(options.frame)
        .setTint(options.tint)
        .setBlendMode(options.isGlowing ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
        .setVisible(true);
      alive.push(particle);
    },

    update(seconds) {
      for (let i = alive.length - 1; i >= 0; i -= 1) {
        const p = alive[i];
        p.age += seconds;
        if (p.age >= p.life) {
          p.image.setVisible(false);
          free.push(p);
          alive.splice(i, 1);
          continue;
        }
        const slow = Math.exp(-p.drag * seconds);
        p.vx *= slow;
        p.vy = p.vy * slow + p.gravity * seconds;
        p.x += p.vx * seconds;
        p.y += p.vy * seconds;
        p.angle += p.spin * seconds;

        const t = p.age / p.life;
        const size = (p.size[0] + (p.size[1] - p.size[0]) * t) / WORLD_SCALE;
        p.image
          .setPosition(p.x, p.y)
          .setScale(size)
          .setRotation(p.facesTravel ? Math.atan2(p.vy, p.vx) : p.angle)
          .setAlpha(p.alpha * (1 - t) * Math.min(1, t * 12 + 0.3));
      }
    },
  };
}
