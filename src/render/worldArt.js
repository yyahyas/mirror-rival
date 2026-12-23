// Paints the broken mirrors, glass and light used around the fighters, once, at
// start-up. Shapes are random but always the same, so every visit looks alike.

import { createAtlas, paintBlurred } from './atlas.js';

export const WORLD_ATLAS = 'world';
export const WORLD_SCALE = 1.25;
export const CRACK_STAGES = 3;
export const SHARD_KINDS = 6;
export const FADE_HEIGHT = 160;
export const BEAM_LENGTH = 100;

// The great mirror behind the fight, as a broken-edged window.
const GREAT_MIRROR = [[-300, -168], [-196, -236], [-40, -214], [92, -246], [262, -196], [318, -60], [286, 92], [306, 206], [120, 232], [-20, 214], [-176, 238], [-304, 176], [-278, 34], [-330, -62]];
// A tall one for the title screen, standing on the floor.
const TALL_MIRROR = [[-150, -430], [-62, -486], [58, -462], [168, -500], [214, -396], [196, -214], [226, -70], [204, 0], [-184, 0], [-206, -122], [-176, -262]];

function repeatableRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function trace(c, points) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}

const extent = (points, pad) => ({
  left: Math.min(...points.map(([x]) => x)) - pad,
  right: Math.max(...points.map(([x]) => x)) + pad,
  top: Math.min(...points.map(([, y]) => y)) - pad,
  bottom: Math.max(...points.map(([, y]) => y)) + pad,
});

// Only the part of the mirror that cracks can reach, so less is drawn each frame.
function crackBox(points, [x, y], reach) {
  const mirror = extent(points, 4);
  const farthest = reach + 60; // a crack's last piece can end past its reach
  return {
    left: Math.max(mirror.left, x - farthest),
    right: Math.min(mirror.right, x + farthest),
    top: Math.max(mirror.top, y - farthest),
    bottom: Math.min(mirror.bottom, y + farthest),
  };
}

// Dark glass with slanted streaks of light and a bright broken edge.
function paintGlass(c, points, { streaks, random, edge = 0.75, depth = 1 }) {
  const { left, right, top, bottom } = extent(points, 0);
  trace(c, points);
  const body = c.createLinearGradient(left, top, right, bottom);
  body.addColorStop(0, `rgba(58,68,140,${0.62 * depth})`);
  body.addColorStop(0.45, `rgba(20,24,58,${0.7 * depth})`);
  body.addColorStop(1, `rgba(9,11,28,${0.85 * depth})`);
  c.fillStyle = body;
  c.fill();

  c.save();
  c.clip();
  for (let i = 0; i < streaks; i += 1) {
    const x = left + (right - left) * (0.1 + random() * 1.2);
    const width = 14 + random() * 60;
    const light = c.createLinearGradient(x, 0, x + width, 0);
    light.addColorStop(0, 'rgba(150,170,255,0)');
    light.addColorStop(0.5, `rgba(150,170,255,${0.05 + random() * 0.09})`);
    light.addColorStop(1, 'rgba(150,170,255,0)');
    c.fillStyle = light;
    c.save();
    c.transform(1, 0, -0.55, 1, 0, 0); // slant the whole streak
    c.fillRect(x, top, width, bottom - top);
    c.restore();
  }
  c.restore();

  // Broken glass catches the light unevenly along its edge.
  points.forEach(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(nextX, nextY);
    c.lineWidth = 1 + random() * 2;
    c.strokeStyle = `rgba(170,186,255,${edge * (0.25 + random() * 0.75)})`;
    c.stroke();
  });
}

// Cracks spreading from one point: jagged spokes, joined by a few rings.
function paintCracks(c, points, [originX, originY], { spokes, reach, rings, random }) {
  c.save();
  trace(c, points);
  c.clip();
  c.lineJoin = 'round';
  const lines = [];
  for (let i = 0; i < spokes; i += 1) {
    let angle = ((i + random() * 0.7) / spokes) * Math.PI * 2;
    const length = reach * (0.55 + random() * 0.45);
    const line = [[originX, originY]];
    for (let travelled = 0; travelled < length; ) {
      const step = 22 + random() * 38;
      angle += (random() - 0.5) * 0.5;
      const [x, y] = line.at(-1);
      line.push([x + Math.cos(angle) * step, y + Math.sin(angle) * step]);
      travelled += step;
    }
    lines.push(line);
    line.slice(1).forEach(([x, y], k) => {
      const [fromX, fromY] = line[k];
      const fade = 1 - k / line.length;
      c.beginPath();
      c.moveTo(fromX, fromY);
      c.lineTo(x, y);
      c.lineWidth = 0.7 + fade * 1.5;
      c.strokeStyle = `rgba(214,224,255,${0.2 + fade * 0.6})`;
      c.stroke();
    });
  }
  for (let ring = 1; ring <= rings; ring += 1) {
    lines.forEach((line, i) => {
      const from = line[ring];
      const to = lines[(i + 1) % lines.length][ring];
      if (!from || !to || random() < 0.3) return;
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.lineWidth = 0.9;
      c.strokeStyle = 'rgba(200,212,255,0.4)';
      c.stroke();
      if (random() < 0.5) {
        // A splinter turned slightly, so it catches more light than its neighbours.
        c.beginPath();
        c.moveTo(...from);
        c.lineTo(...to);
        c.lineTo(...line[ring - 1]);
        c.fillStyle = `rgba(170,190,255,${0.05 + random() * 0.1})`;
        c.fill();
      }
    });
  }
  c.restore();
}

function shardShape(random, width, height) {
  const lean = (random() - 0.5) * width * 0.5;
  const w = width / 2;
  const h = height / 2;
  return [
    [lean - w * (0.2 + random() * 0.3), -h],
    [lean + w * (0.3 + random() * 0.4), -h * (0.8 + random() * 0.2)],
    [w, -h * (0.1 + random() * 0.4)],
    [w * (0.5 + random() * 0.4), h * (0.5 + random() * 0.3)],
    [-lean * 0.6, h],
    [-w * (0.7 + random() * 0.3), h * (0.2 + random() * 0.4)],
    [-w, -h * (0.2 + random() * 0.3)],
  ];
}

export function bakeWorld(textures) {
  if (textures.exists(WORLD_ATLAS)) return;
  const atlas = createAtlas(2048, 2600, WORLD_SCALE);
  const random = repeatableRandom(20);

  atlas.add('great-mirror', extent(GREAT_MIRROR, 4), (c) => paintGlass(c, GREAT_MIRROR, { streaks: 9, random }));
  const impact = [74, -72];
  for (let stage = 0; stage < CRACK_STAGES; stage += 1) {
    const options = { spokes: 6 + stage * 5, reach: 130 + stage * 150, rings: stage * 2, random };
    atlas.add(`great-cracks-${stage}`, crackBox(GREAT_MIRROR, impact, options.reach), (c) => paintCracks(c, GREAT_MIRROR, impact, options));
  }

  atlas.add('tall-mirror', extent(TALL_MIRROR, 4), (c) => paintGlass(c, TALL_MIRROR, { streaks: 7, random, edge: 1 }));
  for (const [name, origin, options] of [
    ['tall-cracks', [96, -396], { spokes: 9, reach: 190, rings: 2, random }],
    ['tall-tap', [-104, -248], { spokes: 11, reach: 150, rings: 3, random }],
  ]) {
    atlas.add(name, crackBox(TALL_MIRROR, origin, options.reach), (c) => paintCracks(c, TALL_MIRROR, origin, options));
  }

  for (let kind = 0; kind < SHARD_KINDS; kind += 1) {
    const shape = shardShape(random, 90 + kind * 16, 250 + kind * 26);
    atlas.add(`shard-${kind}`, extent(shape, 3), (c) => {
      paintGlass(c, shape, { streaks: 3, random, depth: 0.9 });
      const [x, y] = shape[2];
      paintCracks(c, shape, [x * 0.6, y], { spokes: 5, reach: 120, rings: 1, random });
    });
  }

  // Tall fades, stretched sideways across the whole screen. Phaser can draw
  // gradients itself, but preparing its gradient program takes over a second.
  const addFade = (name, stops) =>
    atlas.add(name, { left: -6, top: 0, right: 6, bottom: FADE_HEIGHT }, (c) => {
      const fade = c.createLinearGradient(0, 0, 0, FADE_HEIGHT);
      for (const [at, color] of stops) fade.addColorStop(at, color);
      c.fillStyle = fade;
      c.fillRect(-6, 0, 12, FADE_HEIGHT);
    });
  addFade('sky', [[0, '#05060d'], [0.55, '#0a0d20'], [1, '#161b41']]);
  // Clear at the horizon and darker towards the viewer, so reflections fade out.
  addFade('floor', [[0, 'rgba(12,16,38,0.5)'], [0.55, 'rgba(8,10,24,0.86)'], [1, '#05060d']]);

  atlas.add('glow', { left: -100, top: -100, right: 100, bottom: 100 }, (c) => {
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 98);
    light.addColorStop(0, 'rgba(255,255,255,1)');
    light.addColorStop(0.25, 'rgba(255,255,255,0.52)');
    light.addColorStop(0.6, 'rgba(255,255,255,0.13)');
    light.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = light;
    c.fillRect(-100, -100, 200, 200);
  });
  atlas.add('puff', { left: -44, top: -44, right: 44, bottom: 44 }, (c) => {
    for (let i = 0; i < 9; i += 1) {
      const x = (random() - 0.5) * 34;
      const y = (random() - 0.5) * 34;
      const cloud = c.createRadialGradient(x, y, 0, x, y, 24);
      cloud.addColorStop(0, 'rgba(255,255,255,0.24)');
      cloud.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = cloud;
      c.fillRect(-44, -44, 88, 88);
    }
  });
  atlas.add('spark', { left: -26, top: -4, right: 26, bottom: 4 }, (c) => {
    const streak = c.createLinearGradient(-26, 0, 26, 0);
    streak.addColorStop(0, 'rgba(255,255,255,0)');
    streak.addColorStop(0.8, 'rgba(255,255,255,1)');
    streak.addColorStop(1, 'rgba(255,255,255,0.4)');
    c.fillStyle = streak;
    c.beginPath();
    c.moveTo(-26, 0);
    c.quadraticCurveTo(14, -4, 26, 0);
    c.quadraticCurveTo(14, 4, -26, 0);
    c.fill();
  });
  atlas.add('swipe', { left: -100, top: -26, right: 100, bottom: 26 }, (c) => {
    paintBlurred(c, 12, (shape) => {
      shape.beginPath();
      shape.moveTo(-96, 0);
      shape.quadraticCurveTo(50, -18, 88, 0);
      shape.quadraticCurveTo(50, 18, -96, 0);
    });
  });
  // A glowing line, stretched to any length.
  atlas.add('beam', { left: -14, top: -14, right: BEAM_LENGTH + 14, bottom: 14 }, (c) => {
    c.lineCap = 'round';
    c.strokeStyle = c.shadowColor = '#fff';
    for (const [width, blur] of [[2, 14], [3.6, 6]]) {
      c.lineWidth = width;
      c.shadowBlur = blur;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(BEAM_LENGTH, 0);
      c.stroke();
    }
  });
  atlas.add('ring', { left: -80, top: -80, right: 80, bottom: 80 }, (c) => {
    c.shadowColor = '#fff';
    c.shadowBlur = 16;
    c.strokeStyle = '#fff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(0, 0, 66, 0, Math.PI * 2);
    c.stroke();
  });
  for (let kind = 0; kind < 3; kind += 1) {
    const size = 9 + kind * 3;
    const shape = [[-size, -size * 0.4], [size * 0.2, -size], [size, size * 0.3], [-size * 0.3, size * 0.8]];
    atlas.add(`splinter-${kind}`, extent(shape, 1), (c) => {
      trace(c, shape);
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fill();
      c.strokeStyle = '#fff';
      c.stroke();
    });
  }
  atlas.register(textures, WORLD_ATLAS);
}
