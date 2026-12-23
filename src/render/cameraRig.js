// Moves the camera: fits the play area to the screen, shakes on impact, and leans
// in on a knockout. Shake is a store of energy that drains away, so several hits
// add up smoothly instead of restarting.

import { ARENA } from '../config/balance.js';

const DRAIN = 2.6; // energy lost per second
const FARTHEST = 26; // world units, at full energy

export function createCameraRig(camera, getView) {
  let energy = 0;
  let closeness = 0; // 0 is the normal view, 1 is fully leaned in
  let wantsCloseness = 0;
  let target = { x: ARENA.width / 2, y: ARENA.height / 2 };

  return {
    shake(amount) {
      energy = Math.min(1, energy + amount);
    },
    leanInOn(x, y) {
      wantsCloseness = 1;
      target = { x, y };
    },
    release() {
      wantsCloseness = 0;
    },
    update(seconds, time) {
      energy = Math.max(0, energy - DRAIN * seconds);
      closeness += (wantsCloseness - closeness) * (1 - Math.exp(-(wantsCloseness ? 7 : 3) * seconds));

      const strength = energy * energy * FARTHEST;
      const shakeX = Math.sin(time * 71) * strength;
      const shakeY = Math.sin(time * 93 + 1) * strength * 0.7;
      const x = ARENA.width / 2 + (target.x - ARENA.width / 2) * closeness * 0.45;
      const y = ARENA.height / 2 + (target.y - ARENA.height / 2) * closeness * 0.45;
      camera.setZoom(getView().zoom * (1 + closeness * 0.16));
      camera.centerOn(x + shakeX, y + shakeY);
    },
  };
}
