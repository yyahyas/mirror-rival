// Starts Phaser and keeps its canvas matched to the page. Phaser only draws:
// the rules, input and menus live in other modules.

import Phaser from 'phaser';
import { COLORS } from '../config/theme.js';
import { FightScene } from './fightScene.js';
import { fitView } from './viewport.js';

export function startRenderer(parent, session) {
  let view = measure();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.background,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    fps: { smoothStep: false }, // the step clock needs the true frame time
    scale: {
      // Phaser's EXPAND mode reads its size only once, at start. Sizing the
      // canvas ourselves lets the sharpness change while the game runs.
      mode: Phaser.Scale.NONE,
      width: view.canvasWidth,
      height: view.canvasHeight,
      zoom: 1 / view.density,
    },
    scene: new FightScene(session, () => view),
  });

  function measure() {
    const fitted = fitView(parent.clientWidth, parent.clientHeight, window.devicePixelRatio);
    // The HUD and menus scale from the same unit, so they always match the fight.
    document.documentElement.style.setProperty('--unit', `${fitted.unit}px`);
    return fitted;
  }

  new ResizeObserver(() => {
    if (parent.clientWidth === 0 || parent.clientHeight === 0) return;
    view = measure();
    if (!game.isBooted) return;
    game.scale.resize(view.canvasWidth, view.canvasHeight);
    game.scale.setZoom(1 / view.density);
  }).observe(parent);
}
