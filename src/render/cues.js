// The two big moments, drawn around the enemy. When it reads the player, sharp
// red frames snap shut on it like a lock. When it is fooled, it cracks like a
// mirror in the player's colour.

import Phaser from 'phaser';
import { BODY } from '../config/balance.js';
import { ENEMY_LOOK, PLAYER_LOOK } from '../config/theme.js';
import { BEAM_LENGTH, WORLD_ATLAS, WORLD_SCALE } from './worldArt.js';

const SHOWN_FOR = 0.7;
const CRACKS = [
  [[-12, -10], [-44, -22], [-58, -56], [-104, -74]],
  [[-14, 12], [-50, 20], [-62, 52], [-112, 62]],
  [[14, -14], [36, -44], [76, -48], [98, -86]],
  [[16, 10], [54, 18], [70, 46], [116, 50]],
  [[2, -24], [-10, -66], [12, -96], [2, -134]],
  [[-2, 26], [10, 62], [-8, 92], [4, 118]],
];
const MOST_LINES = CRACKS.reduce((total, crack) => total + crack.length - 1, 0);

export function createCues(scene, layer) {
  const beams = Array.from({ length: MOST_LINES }, () => {
    const beam = scene.add.image(0, 0, WORLD_ATLAS, 'beam').setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    layer.add(beam);
    return beam;
  });
  let used = 0;
  let cue = null; // { correct, age }

  // One glowing line through the points, made of a stretched beam for each piece.
  function glowingLine(points, color, alpha, width) {
    for (let i = 1; i < points.length; i += 1) {
      const [fromX, fromY] = points[i - 1];
      const [toX, toY] = points[i];
      beams[used]
        .setVisible(true)
        .setTint(color)
        .setAlpha(alpha)
        .setPosition(fromX, fromY)
        .setRotation(Math.atan2(toY - fromY, toX - fromX))
        .setScale(Math.hypot(toX - fromX, toY - fromY) / BEAM_LENGTH / WORLD_SCALE, width / WORLD_SCALE);
      used += 1;
    }
  }

  function drawRead(age, x, y) {
    for (const [delay, size] of [[0, 1], [0.12, 0.82]]) {
      const t = Math.min(1, Math.max(0, (age - delay) / 0.3));
      if (t === 0) continue;
      const reach = (250 - 105 * (1 - (1 - t) ** 3)) * size;
      const side = reach * 0.62;
      const frame = [[x, y - reach], [x + side, y], [x, y + reach], [x - side, y], [x, y - reach]];
      glowingLine(frame, ENEMY_LOOK.edge, Math.min(1, t * 2) * (1 - age ** 3), 1.2);
    }
  }

  function drawFooled(age, x, y) {
    const shown = Math.min(1, age / 0.16);
    const spread = 1 + age * 0.16;
    for (const crack of CRACKS) {
      const points = crack.slice(0, Math.max(2, Math.ceil(crack.length * shown)));
      glowingLine(points.map(([dx, dy]) => [x + dx * spread, y + dy * spread]), PLAYER_LOOK.edge, 1 - age ** 2, 1);
    }
  }

  return {
    show(correct) {
      cue = { correct, age: 0 };
    },
    draw(seconds, x, feetY) {
      used = 0;
      if (cue) {
        cue.age += seconds / SHOWN_FOR;
        if (cue.age >= 1) cue = null;
        else if (cue.correct) drawRead(cue.age, x, feetY - BODY.height * 0.5);
        else drawFooled(cue.age, x, feetY - BODY.height * 0.55);
      }
      for (let i = used; i < beams.length; i += 1) beams[i].setVisible(false);
    },
  };
}
