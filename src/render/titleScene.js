// The title: the hero stands before a tall mirror and the reflection copies every
// move. Then, for a moment, it moves by itself.

import Phaser from 'phaser';
import { ENEMY_LOOK, PLAYER_LOOK } from '../config/theme.js';
import { createCameraRig } from './cameraRig.js';
import { createEffects } from './effects.js';
import { bakeFighter } from './fighterArt.js';
import { FighterView } from './fighterView.js';
import { MirrorWorld } from './mirrorWorld.js';
import { createParticles } from './particles.js';
import { blendPoses, CALM, HAND_ON_GLASS, standing, targetPose } from './poses.js';
import { bakeWorld, WORLD_SCALE } from './worldArt.js';

const FLOOR_Y = 606;
const BODY_SCALE = 1.66;
const HERO_X = 664;
const SHADOW_X = 966;
const MIRROR = { x: 946, scale: 1.08 };
const TAP_POINT = { x: MIRROR.x - 104 * MIRROR.scale, y: FLOOR_Y - 248 * MIRROR.scale };

// Seconds into the loop.
const LOOP = 12;
const ALONE = { starts: 2.7, raisesHand: 3.6, taps: 4.15, ends: 5.9 };
const FLINCH = { starts: 4.2, ends: 6.3 };
const PUNCHES = [{ at: 7.6, usesNearArm: false }, { at: 8.5, usesNearArm: true }];

export class TitleScene extends Phaser.Scene {
  constructor({ getView, quality, settings }) {
    super('Title');
    Object.assign(this, { getView, quality, settings });
  }

  create() {
    bakeFighter(this.textures);
    bakeWorld(this.textures);
    this.clock = 0;
    this.hasTapped = false;

    this.world = new MirrorWorld(this, { floorY: FLOOR_Y });
    this.addMirror(1);
    this.addMirror(-1);
    const options = { floorY: FLOOR_Y, scale: BODY_SCALE };
    this.shadow = new FighterView(this, this.world, ENEMY_LOOK, options);
    this.hero = new FighterView(this, this.world, PLAYER_LOOK, options);

    const layer = this.add.layer();
    this.rig = createCameraRig(this.cameras.main, this.getView);
    this.effects = createEffects(this, {
      layer,
      particles: createParticles(this, layer),
      rig: this.rig,
      quality: this.quality,
      settings: this.settings,
    });
  }

  addMirror(flip) {
    const layer = flip > 0 ? this.world.back : this.world.reflections;
    const add = (frame) =>
      this.world
        .addImage(layer, frame)
        .setPosition(MIRROR.x, FLOOR_Y)
        .setScale(MIRROR.scale / WORLD_SCALE, (MIRROR.scale * flip) / WORLD_SCALE)
        .setAlpha(flip > 0 ? 1 : 0.4);
    add('tall-mirror');
    add('tall-cracks');
    if (flip > 0) this.tapCracks = add('tall-tap').setAlpha(0);
    for (const { wall } of this.world.lights) this.world.back.bringToTop(wall);
  }

  update(time, delta) {
    this.quality.note(delta);
    const seconds = Math.min(0.05, delta / 1000);
    this.clock += seconds;
    const now = this.clock % LOOP;
    const isAlone = now > ALONE.starts && now < ALONE.ends;

    this.hero.moveTowards(heroPose(now, this.clock), 13, seconds);
    if (isAlone) this.shadow.moveTowards(shadowPose(now, this.clock), 8, seconds);
    else this.shadow.moveTowards(this.hero.pose, now < ALONE.starts || now > ALONE.ends + 0.4 ? 400 : 20, seconds);

    this.hero.place({ x: HERO_X, feetY: FLOOR_Y, facing: 1, seconds, time: this.clock });
    this.shadow.place({ x: SHADOW_X, feetY: FLOOR_Y - 9, facing: -1, seconds, time: this.clock });

    const unease = isAlone ? 1 : 0;
    this.awake = (this.awake ?? 0) + (unease - (this.awake ?? 0)) * (1 - Math.exp(-5 * seconds));
    const { isSimple } = this.quality;
    this.hero.setLook({ solidity: 1, glow: 0.24, eye: 0.6, isSimple });
    this.shadow.setLook({ solidity: 0.72 + this.awake * 0.28, glow: 0.14 + this.awake * 0.14, eye: 0.35 + this.awake * 0.65, isSimple });
    this.effects.smoke(this.shadow, 0.35 + this.awake * 0.4);

    this.tapGlass(now, seconds);
    this.effects.update(seconds);
    this.world.update(seconds, this.clock, 640 + Math.sin(this.clock * 0.22) * 230, [
      { x: HERO_X, height: 40, strength: 1 },
      { x: SHADOW_X, height: 40, strength: 0.75 + this.awake * 0.5 },
    ]);
    this.rig.update(seconds, this.clock);
  }

  tapGlass(now, seconds) {
    if (now >= ALONE.taps && now < ALONE.ends && !this.hasTapped) {
      this.hasTapped = true;
      this.tapCracks.setAlpha(1);
      this.effects.glass(TAP_POINT.x, TAP_POINT.y, 12, ENEMY_LOOK.edge, 330);
      if (!this.settings.reducedEffects) this.rig.shake(0.4);
    }
    if (now < ALONE.starts) this.hasTapped = false;
    if (now > ALONE.ends) this.tapCracks.setAlpha(this.tapCracks.alpha * Math.exp(-1.2 * seconds));
    this.tapCracks.setVisible(this.tapCracks.alpha > 0.01);
  }
}

function heroPose(now, time) {
  const punch = PUNCHES.find(({ at }) => now >= at && now < at + 0.6);
  if (punch) {
    const steps = (now - punch.at) * 60;
    return targetPose({ state: 'punch', steps, usesNearArm: punch.usesNearArm }, time);
  }
  if (now > FLINCH.starts && now < FLINCH.ends) return targetPose({ state: 'block' }, time);
  if (now < 0.9 || now > LOOP - 1.6) return standing(time, CALM);
  return standing(time);
}

// Lowers its guard, looks at the hero, then reaches out and taps the glass.
function shadowPose(now, time) {
  if (now < ALONE.raisesHand) return { ...standing(time, CALM), head: 0.14 };
  const press = Math.max(0, Math.min(1, (now - ALONE.taps + 0.06) / 0.06));
  const reaching = { ...HAND_ON_GLASS, farHandX: 66, hipX: 4 };
  return blendPoses(standing(time, reaching), HAND_ON_GLASS, press);
}
