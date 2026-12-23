// Paints the fighter's body parts, once, in shades of grey. Colour is added when
// they are drawn, so both fighters share exactly the same body.
//
// Every part has five versions:
//   fill - the solid shape      edge - slightly larger, shows as a bright outline
//   halo - a wide soft glow     soft - a blurred body, for a shadow out of focus
//   both - fill and edge in one piece, for the dim reflection in the floor

import { BONES } from './skeleton.js';
import { createAtlas, FIGHTER_SCALE, paintBlurred } from './atlas.js';

export const FIGHTER_ATLAS = 'fighter';
const EDGE = 2.6;

// A limb hanging down from its joint, wider where the muscle is.
function limb(length, top, bottom, front, back) {
  return (c) => {
    c.beginPath();
    c.arc(0, 0, top, Math.PI, 0);
    c.bezierCurveTo(top + front, length * 0.3, bottom + front * 0.5, length * 0.65, bottom, length);
    c.arc(0, length, bottom, 0, Math.PI);
    c.bezierCurveTo(-bottom - back * 0.5, length * 0.65, -top - back, length * 0.3, -top, 0);
    c.closePath();
  };
}

function torso(c) {
  c.beginPath();
  c.moveTo(-12, 4);
  c.bezierCurveTo(-13, -14, -21, -26, -20, -44);
  c.bezierCurveTo(-20, -56, -13, -62, -6, -64);
  c.lineTo(7, -64);
  c.bezierCurveTo(16, -61, 22, -53, 21, -42);
  c.bezierCurveTo(21, -26, 13, -14, 12, 4);
  c.closePath();
}

function pelvis(c) {
  c.beginPath();
  c.moveTo(-13, -7);
  c.lineTo(13, -7);
  c.bezierCurveTo(16, 4, 13, 14, 5, 17);
  c.lineTo(-6, 17);
  c.bezierCurveTo(-15, 14, -17, 4, -13, -7);
  c.closePath();
}

function head(c) {
  c.beginPath();
  c.moveTo(-7, 3);
  c.bezierCurveTo(-9, -5, -16, -12, -15.5, -25);
  c.bezierCurveTo(-15, -38, -5, -43, 3, -42);
  c.bezierCurveTo(12, -41, 16, -34, 15.5, -26);
  c.lineTo(18, -18);
  c.lineTo(14.5, -14);
  c.lineTo(13, -5);
  c.bezierCurveTo(10, -1, 6, 0, 5, 3);
  c.closePath();
}

function foot(c) {
  c.beginPath();
  c.moveTo(-8, -6);
  c.lineTo(6, -6);
  c.bezierCurveTo(12, 0, 21, 1, 23, 5);
  c.quadraticCurveTo(24, 8, 20, 8);
  c.lineTo(-9, 8);
  c.quadraticCurveTo(-13, 4, -8, -6);
  c.closePath();
}

function foreArm(c) {
  limb(BONES.foreArm, 7.6, 6, 1.5, 1.5)(c);
  const y = BONES.foreArm + 2;
  c.moveTo(-8.5, y);
  c.bezierCurveTo(-10, y - 9, 10, y - 9, 9, y);
  c.bezierCurveTo(10.5, y + 7, 7, y + 12, 1, y + 11.5);
  c.bezierCurveTo(-7, y + 11.5, -9.5, y + 7, -8.5, y);
}

// `bands` are lighter cloth wraps: [top, bottom] along the part.
const PARTS = {
  head: { trace: head, box: [-18, -45, 21, 6], bands: [[-33, -27]], light: 10 },
  torso: { trace: torso, box: [-23, -67, 24, 7], light: 16 },
  pelvis: { trace: pelvis, box: [-19, -10, 19, 20], bands: [[-6, 0]], light: 12 },
  upperArm: { trace: limb(BONES.upperArm, 9, 7.4, 2.5, 2), box: [-14, -12, 14, 45], light: 7 },
  foreArm: { trace: foreArm, box: [-13, -11, 14, 50], bands: [[18, 29]], light: 7 },
  thigh: { trace: limb(BONES.thigh, 12.5, 8.5, 3, 2.5), box: [-19, -16, 19, 63], light: 10 },
  shin: { trace: limb(BONES.shin, 8.6, 5.6, 1, 4), box: [-16, -12, 13, 58], bands: [[36, 48]], light: 7 },
  foot: { trace: foot, box: [-15, -10, 27, 11], light: 12 },
};

const grey = (level) => `rgb(${level},${level},${level})`;

function paintFill(c, { trace, box: [left, top, right, bottom], bands = [], light }) {
  trace(c);
  // Lit from the front, falling into shade at the back.
  const shading = c.createLinearGradient(-light, 0, light * 1.4, 0);
  shading.addColorStop(0, grey(20));
  shading.addColorStop(0.55, grey(95));
  shading.addColorStop(1, grey(190));
  c.fillStyle = shading;
  c.fill();
  c.save();
  c.clip();
  for (const [from, to] of bands) {
    c.fillStyle = 'rgba(255,255,255,0.62)';
    c.fillRect(left, from, right - left, to - from);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillRect(left, to, right - left, 1.6);
  }
  c.restore();
}

export function bakeFighter(textures) {
  if (textures.exists(FIGHTER_ATLAS)) return;
  const atlas = createAtlas(2048, 1600, FIGHTER_SCALE);

  for (const [name, part] of Object.entries(PARTS)) {
    const [left, top, right, bottom] = part.box;
    const boxWith = (pad) => ({ left: left - pad, top: top - pad, right: right + pad, bottom: bottom + pad });
    atlas.add(`${name}-fill`, boxWith(0), (c) => paintFill(c, part));
    const paintEdge = (c) => {
      part.trace(c);
      c.fillStyle = c.strokeStyle = '#fff';
      c.lineWidth = EDGE * 2;
      c.lineJoin = 'round';
      c.fill();
      c.stroke();
    };
    atlas.add(`${name}-edge`, boxWith(2), paintEdge);
    atlas.add(`${name}-both`, boxWith(2), (c) => {
      paintEdge(c);
      paintFill(c, part);
    });
    atlas.add(`${name}-halo`, boxWith(30), (c) => paintBlurred(c, 34, part.trace));
    atlas.add(`${name}-soft`, boxWith(12), (c) => paintBlurred(c, 13, part.trace));
  }

  atlas.add('eye', { left: -9, top: -4, right: 9, bottom: 4 }, (c) => {
    c.beginPath();
    c.moveTo(-7, -2.4);
    c.lineTo(7, -0.6);
    c.lineTo(5, 2.6);
    c.lineTo(-4, 1.6);
    c.closePath();
    c.fillStyle = '#fff';
    c.fill();
  });

  // One link of the headband's tails, stretched to fit as it moves.
  atlas.add('ribbon', { left: -1, top: -5, right: 17, bottom: 5 }, (c) => {
    c.beginPath();
    c.roundRect(0, -4, 16, 8, 3);
    c.fillStyle = '#fff';
    c.fill();
  });

  atlas.register(textures, FIGHTER_ATLAS);
}
