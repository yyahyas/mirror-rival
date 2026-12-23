// Starts Phaser and keeps its canvas matched to the page. Phaser only draws:
// the rules, input and menus live in other modules.

import Phaser from 'phaser';
import { COLORS } from '../config/theme.js';
import { FightScene } from './fightScene.js';
import { createQuality } from './quality.js';
import { TitleScene } from './titleScene.js';
import { fitView } from './viewport.js';

export function startRenderer(parent, session, settings) {
  const quality = createQuality(resize);
  let view = measure();
  const tools = { session, settings, quality, getView: () => view };
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.background,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    fps: { smoothStep: false }, // the step clock needs the true frame time
    render: {
      sdfShapes: false, // plain lines need a much smaller graphics program
      // Every painted piece already has soft edges. Smoothing the whole canvas again
      // costs a fifth of each frame on a laptop at full HD.
      antialiasGL: false,
    },
    scale: {
      // Phaser's EXPAND mode reads its size only once, at start. Sizing the
      // canvas ourselves lets the sharpness change while the game runs.
      mode: Phaser.Scale.NONE,
      width: view.canvasWidth,
      height: view.canvasHeight,
      zoom: view.canvasScale,
    },
    scene: [new TitleScene(tools), new FightScene(tools)],
  });

  function measure() {
    const pixelRatio = window.devicePixelRatio * quality.sharpness;
    const fitted = fitView(parent.clientWidth, parent.clientHeight, pixelRatio);
    // The HUD and menus scale from the same unit, so they always match the fight.
    document.documentElement.style.setProperty('--unit', `${fitted.unit}px`);
    return fitted;
  }

  function resize() {
    if (parent.clientWidth === 0 || parent.clientHeight === 0) return;
    view = measure();
    if (!game.isBooted) return;
    game.scale.resize(view.canvasWidth, view.canvasHeight);
    game.scale.setZoom(view.canvasScale);
  }
  new ResizeObserver(resize).observe(parent);

  return {
    game,
    showTitle() {
      game.scene.stop('Fight').start('Title');
    },
    showFight() {
      if (game.scene.isActive('Fight')) return;
      game.scene.stop('Title').start('Fight');
    },
  };
}
