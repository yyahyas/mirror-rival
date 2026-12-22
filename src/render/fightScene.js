// Draws the fight. It reads the session and never changes the rules' data.

import Phaser from 'phaser';
import { ARENA } from '../config/balance.js';
import { COLORS, toNumber } from '../config/theme.js';
import { createCues } from './cues.js';
import { drawFighter } from './shapeFighter.js';

const FAR = 4000; // the background reaches well past any screen shape
const FIGHTER_COLORS = [toNumber(COLORS.player), toNumber(COLORS.enemy)];

export class FightScene extends Phaser.Scene {
  constructor(session, getView) {
    super('Fight');
    this.session = session;
    this.getView = getView;
  }

  create() {
    this.drawBackWall();
    // The same drawing upside down below the floor line makes the reflection.
    this.reflection = this.add.graphics({ x: 0, y: ARENA.floorY * 2 }).setScale(1, -1);
    this.drawFloor();
    this.fighters = this.add.graphics();
    this.cues = createCues(toNumber(COLORS.enemy), toNumber(COLORS.player));
    this.session.onEvent((event) => event.type === 'guessChecked' && this.cues.show(event));

    const fit = () => {
      this.cameras.main.setZoom(this.getView().zoom).centerOn(ARENA.width / 2, ARENA.height / 2);
    };
    fit();
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, fit));
  }

  update(time, delta) {
    this.session.update(delta);

    this.fighters.clear();
    this.reflection.clear();
    const { blend, match } = this.session;
    match.fighters.forEach((fighter, side) => {
      const x = Phaser.Math.Linear(fighter.previousX, fighter.x, blend);
      const feetY = ARENA.floorY - Phaser.Math.Linear(fighter.previousHeight, fighter.height, blend);
      drawFighter(this.reflection, fighter, x, feetY, FIGHTER_COLORS[side]);
      drawFighter(this.fighters, fighter, x, feetY, FIGHTER_COLORS[side]);
      if (side === 1) this.cues.draw(this.fighters, this.session.running ? delta : 0, x, feetY);
    });
  }

  drawBackWall() {
    const wall = this.add.graphics();
    wall.fillLinearGradient(0, 0, 0, ARENA.floorY, [toNumber(COLORS.background), toNumber(COLORS.wall)]);
    wall.fillRect(-FAR, -FAR, FAR * 2 + ARENA.width, FAR + ARENA.floorY);
    // Tall mirror frames, spaced so they line up across the extra width too.
    wall.lineStyle(2, toNumber(COLORS.line), 0.7);
    for (let x = 640 - 220 * 12; x <= 640 + 220 * 12; x += 220) wall.strokeRect(x - 85, 150, 170, 380);
  }

  drawFloor() {
    const floor = this.add.graphics();
    const color = toNumber(COLORS.floor);
    floor.fillLinearGradient(0, ARENA.floorY, 0, ARENA.floorY + 260, [
      { color, alpha: 0.72 },
      { color: toNumber(COLORS.background), alpha: 1 },
    ]);
    floor.fillRect(-FAR, ARENA.floorY, FAR * 2 + ARENA.width, FAR);
    floor.lineStyle(2, toNumber(COLORS.line), 1);
    floor.lineBetween(-FAR, ARENA.floorY, FAR + ARENA.width, ARENA.floorY);
  }
}
