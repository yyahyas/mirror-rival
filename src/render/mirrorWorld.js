// The place the fight happens in: a dark hall of broken mirrors over a polished
// floor. Layers move by different amounts as the fighters do, which gives depth.

import Phaser from 'phaser';
import { ARENA } from '../config/balance.js';
import { COLORS, ENEMY_LOOK, PLAYER_LOOK, toNumber } from '../config/theme.js';
import { CRACK_STAGES, FADE_HEIGHT, SHARD_KINDS, WORLD_ATLAS, WORLD_SCALE } from './worldArt.js';

const FAR = 4000; // backgrounds reach well past any screen shape
const CENTER = ARENA.width / 2;
const { ADD } = Phaser.BlendModes;

// [x, y, size, tilt, drift phase]. They continue far to the sides for wide screens.
const FAR_SHARDS = [
  [-860, 250, 1.3, 0.2, 0], [-620, 330, 1, -0.3, 2], [-390, 220, 1.2, 0.12, 4], [-150, 330, 0.9, -0.2, 1], [96, 200, 1.05, 0.16, 3],
  [1190, 220, 1.1, -0.14, 5], [1420, 330, 0.95, 0.24, 2], [1650, 230, 1.25, -0.1, 0], [1890, 320, 1, 0.3, 4], [2130, 250, 1.2, -0.2, 1],
];
const NEAR_SHARDS = [
  [-700, 420, 1.5, -0.2, 1], [-330, 380, 1.35, 0.26, 3], [-40, 410, 1.1, -0.12, 0], [218, 330, 0.72, 0.3, 2],
  [1066, 330, 0.74, -0.3, 4], [1318, 400, 1.15, 0.14, 1], [1610, 380, 1.4, -0.24, 5], [1960, 420, 1.5, 0.2, 2],
];
const FRONT_SHARDS = [[-250, 660, 1.9, 0.5, 0], [30, 744, 1.3, 1.1, 2], [1256, 742, 1.35, -1.1, 3], [1530, 660, 1.9, -0.5, 1]];

export class MirrorWorld {
  constructor(scene, { floorY = ARENA.floorY } = {}) {
    this.scene = scene;
    this.floorY = floorY;
    this.moving = []; // everything with parallax or drift
    this.focus = 0;

    this.back = scene.add.layer();
    this.reflections = scene.add.layer();
    this.floor = scene.add.layer();
    this.fighters = scene.add.layer();
    this.front = scene.add.layer();

    this.paintBackWall();
    for (const shard of FAR_SHARDS) this.addShard(shard, { depth: 0.035, alpha: 0.42 });
    for (const shard of NEAR_SHARDS) this.addShard(shard, { depth: 0.08, alpha: 0.8 });
    this.paintFloor();
    this.lights = [PLAYER_LOOK.glow, ENEMY_LOOK.glow].map((color) => ({
      wall: this.addLight(this.back, color),
      floor: this.addLight(this.floor, color),
    }));
    for (const shard of FRONT_SHARDS) this.addFrontShard(shard);
  }

  addImage(layer, frame) {
    const image = this.scene.add.image(0, 0, WORLD_ATLAS, frame);
    layer.add(image);
    return image;
  }

  addLight(layer, color) {
    return this.addImage(layer, 'glow').setTint(color).setBlendMode(ADD);
  }

  addFade(layer, frame, top, height) {
    const image = this.addImage(layer, frame).setPosition(CENTER, top);
    image.setScale(FAR / 6 / WORLD_SCALE, height / FADE_HEIGHT / WORLD_SCALE);
  }

  paintBackWall() {
    // Above this the page's own background colour carries on.
    this.addFade(this.back, 'sky', this.floorY - 620, 620);
    // Pale light low on the horizon separates the wall from the floor.
    this.addLight(this.back, 0x4152b8).setPosition(CENTER, this.floorY).setScale(15 / WORLD_SCALE, 1.5 / WORLD_SCALE).setAlpha(0.5);
  }

  paintFloor() {
    this.addFade(this.floor, 'floor', this.floorY, 210);
    const floor = this.scene.add.graphics();
    this.floor.add(floor);
    floor.fillStyle(toNumber(COLORS.background)).fillRect(-FAR, this.floorY + 206, FAR * 2 + ARENA.width, FAR);
    floor.fillStyle(0x93a5ff, 0.6).fillRect(-FAR, this.floorY - 1, FAR * 2 + ARENA.width, 1.6);
    // Long cracks in the floor, flattened by perspective.
    floor.lineStyle(1.4, 0x8fa0f5, 0.2);
    for (const [x, reach] of [[-520, 300], [140, 250], [470, 190], [820, 260], [1130, 210], [1720, 320]]) {
      floor.strokePoints([
        { x, y: this.floorY },
        { x: x + reach * 0.3, y: this.floorY + 22 },
        { x: x + reach * 0.42, y: this.floorY + 66 },
        { x: x + reach, y: this.floorY + 170 },
      ]);
    }
  }

  // The large mirror in the middle. Its cracks spread as the match goes on.
  addGreatMirror() {
    const y = this.floorY - 262;
    const add = (layer, frame, flip) => {
      const image = this.addImage(layer, frame);
      image.setScale(1.06 / WORLD_SCALE, (1.06 * flip) / WORLD_SCALE);
      this.moving.push({ image, x: CENTER, y: flip > 0 ? y : this.floorY * 2 - y, depth: 0.055, drift: 0, phase: 0, tilt: 0 });
      return image;
    };
    add(this.back, 'great-mirror', 1);
    add(this.reflections, 'great-mirror', -1).setAlpha(0.4);
    this.cracks = Array.from({ length: CRACK_STAGES }, (_, stage) => add(this.back, `great-cracks-${stage}`, 1).setAlpha(0));
    // Fighters' light must fall on the mirror, not behind it.
    for (const { wall } of this.lights) this.back.bringToTop(wall);
  }

  showCracks(round) {
    this.crackStage = Math.min(round, CRACK_STAGES) - 1;
  }

  addShard([x, y, size, tilt, phase], { depth, alpha }) {
    const kind = Math.abs(Math.round(x + y)) % SHARD_KINDS;
    const place = (layer, flip, strength) => {
      const image = this.addImage(layer, `shard-${kind}`).setAlpha(alpha * strength);
      image.setScale(size / WORLD_SCALE, (size * flip) / WORLD_SCALE);
      this.moving.push({ image, x, y: flip > 0 ? y : this.floorY * 2 - y, depth, drift: 7 * flip, phase, tilt: tilt * flip });
    };
    const lift = this.floorY - ARENA.floorY;
    y += lift;
    place(this.back, 1, 1);
    place(this.reflections, -1, 0.4);
  }

  // Large dark pieces close to the viewer, only at the bottom corners.
  addFrontShard([x, y, size, tilt, phase]) {
    const image = this.addImage(this.front, `shard-${Math.round(size * 10) % SHARD_KINDS}`);
    image.setScale(size / WORLD_SCALE).setTint(0x4a5390).setAlpha(0.95);
    this.moving.push({ image, x, y, depth: -0.2, drift: 5, phase, tilt });
  }

  // `focus` is where the action is; bodies are [{ x, height, strength }].
  update(seconds, time, focus, bodies) {
    this.focus += (focus - CENTER - this.focus) * (1 - Math.exp(-3 * seconds));
    for (const { image, x, y, depth, drift, phase, tilt } of this.moving) {
      image.setPosition(x + this.focus * depth, y + Math.sin(time * 0.5 + phase) * drift);
      image.setRotation(tilt + Math.sin(time * 0.31 + phase * 1.7) * 0.02 * Math.sign(drift));
    }

    bodies.forEach(({ x, height, strength }, side) => {
      const { wall, floor } = this.lights[side];
      const near = 1 - Math.min(0.6, height / 420);
      wall.setPosition(x, this.floorY - 130 - height).setScale(3.3 / WORLD_SCALE).setAlpha(0.3 * strength);
      floor.setPosition(x, this.floorY + 14).setScale(2.5 / WORLD_SCALE, 0.42 / WORLD_SCALE).setAlpha(0.55 * strength * near);
    });

    this.cracks?.forEach((image, stage) => {
      const wanted = stage <= this.crackStage ? 0.85 : 0;
      image.setAlpha(image.alpha + (wanted - image.alpha) * (1 - Math.exp(-5 * seconds)));
    });
  }
}
