// Draws the fight. It reads the session and never changes the rules' data; the
// one thing it controls is how fast time passes during a knockout.

import Phaser from 'phaser';
import { ARENA } from '../config/balance.js';
import { ENEMY_LOOK, PLAYER_LOOK } from '../config/theme.js';
import { punchStage } from '../game/fighter.js';
import { createCameraRig } from './cameraRig.js';
import { createCues } from './cues.js';
import { createEffects } from './effects.js';
import { bakeFighter } from './fighterArt.js';
import { FighterView } from './fighterView.js';
import { MirrorWorld } from './mirrorWorld.js';
import { createParticles } from './particles.js';
import { bakeWorld } from './worldArt.js';

const KO_SPEED = 0.22; // slow motion
const KO_SECONDS = 1.1;

export class FightScene extends Phaser.Scene {
  constructor({ session, getView, quality, settings }) {
    super('Fight');
    Object.assign(this, { session, getView, quality, settings });
  }

  create() {
    bakeFighter(this.textures);
    bakeWorld(this.textures);
    this.clock = 0;
    this.koLeft = 0;
    this.solidity = 0.3;

    this.world = new MirrorWorld(this);
    this.world.addGreatMirror();
    this.world.showCracks(this.session.match.round);
    this.views = [ENEMY_LOOK, PLAYER_LOOK]
      .map((look) => new FighterView(this, this.world, look, { floorY: ARENA.floorY }))
      .reverse(); // the player is drawn last, on top

    const effectsLayer = this.add.layer();
    this.world.front.setDepth(1); // nearest of all
    this.rig = createCameraRig(this.cameras.main, this.getView);
    this.effects = createEffects(this, {
      layer: effectsLayer,
      particles: createParticles(this, effectsLayer),
      rig: this.rig,
      quality: this.quality,
      settings: this.settings,
    });
    this.cues = createCues(this, effectsLayer);

    const stopListening = this.session.onEvent((event) => this.react(event));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, stopListening);
  }

  react(event) {
    const { fighters } = this.session.match;
    if (event.type === 'guessChecked') {
      if (event.actedOn) this.cues.show(event.correct);
      return;
    }
    if (event.type === 'roundStart' || event.type === 'lessonStart') {
      this.views.forEach((view) => view.snap());
      this.world.showCracks(event.round ?? 1);
      this.rig.release();
      this.koLeft = 0;
      return;
    }
    if (event.type === 'ko' && !this.settings.reducedEffects) {
      this.koLeft = KO_SECONDS;
      this.rig.leanInOn(event.x, ARENA.floorY - 130);
    }
    if (event.side !== undefined) this.effects.react(event, fighters);
  }

  update(time, delta) {
    this.quality.note(delta);
    this.session.update(delta * this.timeSpeed(delta / 1000));

    const { match, enemy, isPaused, blend } = this.session;
    const speed = isPaused ? 0 : this.koLeft > 0 ? KO_SPEED : 1;
    const seconds = Math.min(0.05, delta / 1000) * speed;
    // On impact the rules stand still for a few steps. Bodies still snap into the
    // pose of that moment, so the fist is seen touching its target.
    const bodySeconds = match.freeze > 0 && !isPaused ? delta / 1000 : seconds;
    this.clock += seconds;

    this.drawFighters(match, enemy, blend, bodySeconds);
    this.effects.update(seconds);
    this.cues.draw(seconds, this.views[1].x, this.views[1].feetY);

    const [player, rival] = match.fighters;
    this.world.update(seconds, this.clock, (player.x + rival.x) / 2, [
      { x: this.views[0].x, height: player.height, strength: 1 },
      { x: this.views[1].x, height: rival.height, strength: 0.45 + this.solidity * 0.55 },
    ]);
    this.rig.update(isPaused ? 0 : delta / 1000, time / 1000);
  }

  timeSpeed(seconds) {
    if (this.koLeft <= 0) return 1;
    this.koLeft -= seconds;
    if (this.koLeft <= 0) this.rig.release();
    return KO_SPEED;
  }

  drawFighters(match, enemy, blend, seconds) {
    match.fighters.forEach((fighter, side) => {
      const view = this.views[side];
      const hasWonRound = match.phase === 'roundEnd' && match.roundWinner === side && match.phaseSteps > 40;
      const isFooled = side === 1 && enemy.isHesitating;
      view.followFighter(fighter, {
        x: Phaser.Math.Linear(fighter.previousX, fighter.x, blend),
        feetY: ARENA.floorY - Phaser.Math.Linear(fighter.previousHeight, fighter.height, blend),
        blend: match.freeze > 0 ? 0 : blend,
        seconds,
        time: this.clock + side * 0.9, // so they do not breathe in step
        mood: hasWonRound ? 'win' : isFooled ? 'fooled' : null,
      });
      this.effects.swipe(side, view, punchStage(fighter), fighter.state === 'airPunch');

      const flash = !this.settings.reducedEffects && (fighter.state === 'hit' || fighter.state === 'ko') && fighter.steps < 3;
      const { isSimple } = this.quality;
      if (side === 0) view.setLook({ solidity: 1, glow: 0.24, eye: 0.55, flash, isSimple });
      else this.drawShadow(view, fighter, enemy, isFooled, flash, seconds);
    });
  }

  // The surer the shadow is, the sharper and more solid it looks.
  drawShadow(view, fighter, enemy, isFooled, flash, seconds) {
    const sure = Phaser.Math.Clamp((enemy.guess.confidence - 0.2) / 0.55, 0, 1);
    const wanted = isFooled ? 0 : 0.25 + sure * 0.75;
    this.solidity += (wanted - this.solidity) * (1 - Math.exp(-6 * seconds));
    view.setLook({ solidity: this.solidity, glow: 0.12 + this.solidity * 0.18, eye: 0.35 + this.solidity * 0.65, flash, isSimple: this.quality.isSimple });
    if (seconds === 0) return;
    const isMoving = fighter.state !== 'idle' && fighter.state !== 'block';
    this.effects.smoke(view, (0.25 + (1 - this.solidity) * 0.5 + (isMoving ? 0.25 : 0)) * Math.min(1, seconds * 60));
  }
}
