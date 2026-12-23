// Puts a fighter on screen: poses the skeleton, places every painted part, and
// mirrors it all in the floor. The player and the shadow use the same body and
// the same animations; only the colours and `solidity` differ.

import Phaser from 'phaser';
import { visibleState } from '../game/visible.js';
import { FIGHTER_SCALE } from './atlas.js';
import { FIGHTER_ATLAS } from './fighterArt.js';
import { blendPoses, blendSpeed, targetPose } from './poses.js';
import { createRibbon } from './ribbon.js';
import { PART_ORDER, solveSkeleton } from './skeleton.js';

const EYE = { forward: 10, up: 22 };
const KNOT = { forward: -14, up: 29 };
const HEAD_INDEX = PART_ORDER.findIndex(({ part }) => part === 'head');
const REFLECTION_STRENGTH = 0.55;
const GLOWING_PARTS = new Set(['head', 'torso', 'foreArm', 'thigh', 'shin']);

export class FighterView {
  // look: { edge, light, dark, glow } colours.
  // layers: { reflections, fighters } to draw in.
  constructor(scene, layers, look, { floorY, scale = 1 }) {
    this.scene = scene;
    this.look = look;
    this.scale = scale;
    this.floorY = floorY;
    this.pose = null;
    this.usesNearArm = false;
    this.previousStage = null;
    this.ribbons = [createRibbon(0.55), createRibbon(1)];

    this.halos = this.addParts(layers.fighters, 'halo', look.glow, (part) => GLOWING_PARTS.has(part));
    for (const { image } of this.halos) image.setBlendMode(Phaser.BlendModes.ADD);
    this.softParts = this.addParts(layers.fighters, 'soft', look.dark);
    this.solid = this.addSolid(layers.fighters);
    this.mirrored = this.addParts(layers.reflections, 'both', look.edge);
    for (const { image } of this.mirrored) image.setTint2(look.dark).setTintMode(Phaser.TintModes.MULTIPLY_TWO);
    this.eyeGlow = this.addImage(layers.fighters, 'eye', look.edge).setBlendMode(Phaser.BlendModes.ADD);
  }

  addImage(layer, frame, tint) {
    const image = this.scene.add.image(0, 0, FIGHTER_ATLAS, frame).setTint(tint);
    layer.add(image);
    return image;
  }

  // One image per body part, each remembering which joint it follows.
  addParts(layer, version, tint, isWanted = () => true) {
    return PART_ORDER.map(({ part }, index) => ({ part, index }))
      .filter(({ part }) => isWanted(part))
      .map(({ part, index }) => ({ index, image: this.addImage(layer, `${part}-${version}`, tint) }));
  }

  // Each limb's outline goes behind all of that limb, so joints show no seams.
  addSolid(layer) {
    const { edge, light, dark } = this.look;
    const edges = [];
    const fills = [];
    let ribbon = [];
    for (const limb of ['farArm', 'farLeg', 'nearLeg', 'body', 'nearArm']) {
      if (limb === 'body') {
        ribbon = this.ribbons.map(() => Array.from({ length: 6 }, () => this.addImage(layer, 'ribbon', edge)));
      }
      const members = PART_ORDER.map((entry, index) => ({ ...entry, index })).filter((entry) => entry.limb === limb);
      for (const { part, index } of members) edges[index] = this.addImage(layer, `${part}-edge`, edge);
      for (const { part, index } of members) {
        const isFar = limb.startsWith('far');
        fills[index] = this.addImage(layer, `${part}-fill`, isFar ? mix(light, dark, 0.55) : light)
          .setTint2(dark)
          .setTintMode(Phaser.TintModes.MULTIPLY_TWO);
      }
    }
    return { edges, fills, ribbon, eye: this.addImage(layer, 'eye', edge) };
  }

  // Jump straight to a pose, for a new round.
  snap() {
    this.pose = null;
    this.ribbons.forEach((ribbon) => ribbon.snap());
  }

  // Poses the body from the fight's rules. `blend` is how far we are between steps.
  followFighter(fighter, { x, feetY, blend, seconds, time, mood }) {
    const seen = visibleState(fighter);
    if (seen.stage === 'windup' && this.previousStage !== 'windup') this.usesNearArm = !this.usesNearArm;
    this.previousStage = seen.stage;

    const situation = {
      ...seen,
      steps: fighter.steps + blend,
      stunSteps: fighter.stunSteps,
      walkDirection: seen.walkDirection * fighter.facing,
      usesNearArm: this.usesNearArm,
      mood,
    };
    const speed = blendSpeed(fighter.state, seen.stage);
    this.moveTowards(targetPose(situation, time), speed, seconds);
    this.place({ x, feetY, facing: fighter.facing, seconds, time });
  }

  moveTowards(target, speed, seconds) {
    this.pose = this.pose ? blendPoses(this.pose, target, 1 - Math.exp(-speed * seconds)) : target;
  }

  // Puts every image where the skeleton says.
  place({ x, feetY, facing, seconds, time }) {
    this.x = x;
    this.feetY = feetY;
    this.facing = facing;
    const parts = solveSkeleton(this.pose);
    this.parts = parts;

    parts.forEach((part, index) => {
      this.put(this.solid.edges[index], part);
      this.put(this.solid.fills[index], part);
    });
    for (const { image, index } of this.halos) if (image.visible) this.put(image, parts[index]);
    for (const { image, index } of this.softParts) if (image.visible) this.put(image, parts[index]);
    for (const { image, index } of this.mirrored) if (image.visible) this.putMirrored(image, parts[index]);

    const head = parts[HEAD_INDEX];
    const eye = { ...offset(head, EYE), angle: head.angle };
    this.put(this.solid.eye, eye);
    this.put(this.eyeGlow, eye, 2.2);
    this.placeRibbons(this.toWorld(offset(head, KNOT)), seconds, time);
  }

  placeRibbons(knot, seconds, time) {
    this.ribbons.forEach((ribbon, which) => {
      const points = ribbon.step(knot.x / this.scale, knot.y / this.scale, this.facing, seconds, time);
      for (let i = 0; i < points.length - 1; i += 1) {
        const from = points[i];
        const to = points[i + 1];
        const angle = Math.atan2(to.y - from.y, to.x - from.x);
        const width = (1 - i / points.length) * 0.75 * this.scale;
        this.solid.ribbon[which][i]
          .setPosition(from.x * this.scale, from.y * this.scale)
          .setRotation(angle)
          .setScale((0.72 * this.scale) / FIGHTER_SCALE, width / FIGHTER_SCALE);
      }
    });
  }

  toWorld(point) {
    return { x: this.x + this.facing * point.x * this.scale, y: this.feetY + point.y * this.scale };
  }

  put(image, part, extra = 1) {
    const { x, y } = this.toWorld(part);
    const size = (this.scale * extra) / FIGHTER_SCALE;
    image.setPosition(x, y).setRotation(part.angle * this.facing).setScale(size * this.facing, size);
  }

  putMirrored(image, part) {
    const { x, y } = this.toWorld(part);
    const size = this.scale / FIGHTER_SCALE;
    image
      .setPosition(x, this.floorY * 2 - y)
      .setRotation(-part.angle * this.facing)
      .setScale(size * this.facing, -size);
  }

  // How the body looks. solidity: 0 is a blurred shadow, 1 is sharp and solid.
  // glow: strength of the light around it. flash: white, for an instant, when hit.
  // isSimple: leave out the glow and the reflection, for a struggling device.
  setLook({ solidity = 1, glow = 0.2, flash = false, eye = 0.5, isSimple = false }) {
    this.eyeGlow.setAlpha(eye);
    this.setFlash(flash);

    // Most frames look almost the same as the last one, so there is nothing to do.
    const isNew = !this.shown || Math.abs(this.shown.solidity - solidity) > 0.008 || Math.abs(this.shown.glow - glow) > 0.004;
    if (!isNew && this.shown.isSimple === isSimple) return;
    this.shown = { solidity, glow, isSimple };

    const body = 0.2 + 0.8 * solidity;
    const outline = 0.22 + 0.78 * solidity;
    for (const { image } of this.halos) image.setAlpha(glow).setVisible(!isSimple);
    for (const { image } of this.softParts) image.setAlpha((1 - solidity) * 0.85).setVisible(solidity < 0.98);
    for (const { image } of this.mirrored) image.setAlpha(outline * REFLECTION_STRENGTH).setVisible(!isSimple);
    for (const image of this.solid.edges) image.setAlpha(outline);
    for (const image of this.solid.fills) image.setAlpha(body);
    for (const tail of this.solid.ribbon) for (const image of tail) image.setAlpha(outline);
  }

  setFlash(flash) {
    if (flash === this.isFlashing) return;
    this.isFlashing = flash;
    this.solid.fills.forEach((image, index) => {
      image.setTint(flash ? 0xffffff : this.tintOf(index));
      image.setTintMode(flash ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY_TWO);
    });
  }

  tintOf(index) {
    const { light, dark } = this.look;
    return PART_ORDER[index].limb.startsWith('far') ? mix(light, dark, 0.55) : light;
  }

  // A random spot on the body, in world units, for smoke to rise from.
  pointOnBody() {
    return this.toWorld(this.parts[Math.floor(Math.random() * this.parts.length)]);
  }
}

// A point fixed to a body part, given as forward and up from its pivot.
function offset({ x, y, angle }, { forward, up }) {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return { x: x + forward * cos + up * sin, y: y + forward * sin - up * cos };
}

function mix(from, to, amount) {
  const channel = (shift) => {
    const a = (from >> shift) & 255;
    const b = (to >> shift) & 255;
    return Math.round(a + (b - a) * amount) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}
