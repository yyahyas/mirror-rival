// The two big moments of the game, drawn around the enemy: sharp red diamonds
// close in when it reads the player, and it cracks in the player's colour when
// it has been fooled.

import { BODY } from '../config/balance.js';

const CUE_MS = 620;
const CRACKS = [
  [-70, 40, -30, 14, -46, -8],
  [-58, -54, -26, -30, -10, -44],
  [62, -48, 28, -26, 36, -4],
  [74, 34, 34, 22, 26, 44],
  [4, -96, -6, -58, 12, -36],
];

export function createCues(readColor, fooledColor) {
  let cue = null; // { correct, age }

  return {
    show({ correct, actedOn }) {
      if (actedOn) cue = { correct, age: 0 };
    },
    draw(graphics, ms, x, feetY) {
      if (!cue) return;
      cue.age += ms / CUE_MS;
      if (cue.age >= 1) {
        cue = null;
        return;
      }
      const centerY = feetY - BODY.height * 0.55;
      if (cue.correct) drawRead(graphics, cue.age, x, centerY, readColor);
      else drawFooled(graphics, cue.age, x, centerY, fooledColor);
    },
  };
}

function drawRead(graphics, age, x, y, color) {
  for (const delay of [0, 0.18]) {
    const progress = Math.min(1, Math.max(0, (age - delay) / 0.6));
    const size = 210 - 90 * (1 - (1 - progress) ** 3);
    graphics.lineStyle(6, color, (1 - age) * (progress > 0 ? 1 : 0));
    graphics.strokePoints([{ x, y: y - size }, { x: x + size * 0.7, y }, { x, y: y + size }, { x: x - size * 0.7, y }], true);
  }
}

function drawFooled(graphics, age, x, y, color) {
  const spread = 1 + age * 0.7;
  graphics.lineStyle(6, color, 1 - age ** 2);
  for (const [x1, y1, x2, y2, x3, y3] of CRACKS) {
    graphics.strokePoints([
      { x: x + x1 * 1.5 * spread, y: y + y1 * 1.5 * spread },
      { x: x + x2 * 1.5 * spread, y: y + y2 * 1.5 * spread },
      { x: x + x3 * 1.5 * spread, y: y + y3 * 1.5 * spread },
    ]);
  }
}
