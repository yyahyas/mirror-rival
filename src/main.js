// Connects the parts: input -> session (rules and enemy) -> screen and menus.

import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/big-shoulders/latin-900.css';
import { applyThemeToPage } from './config/theme.js';
import { listenToKeyboard } from './input/keyboard.js';
import { createPlayerInput } from './input/playerInput.js';
import { listenToTouch } from './input/touch.js';
import { startRenderer } from './render/game.js';
import { createSession } from './session.js';
import { loadSettings, saveSettings } from './settings.js';
import { createBanner } from './ui/banner.js';
import { createHud } from './ui/hud.js';
import { createPanel } from './ui/panel.js';
import { createShadowMind } from './ui/shadowMind.js';
import { createXray } from './ui/xray.js';
import './ui/style.css';

applyThemeToPage();

const playerInput = createPlayerInput();
const session = createSession(playerInput.readCommand);
const hud = createHud();
const banner = createBanner();
const panel = createPanel();
const shadowMind = createShadowMind();
const xray = createXray();
const settings = loadSettings();
xray.setVisible(settings.xray);

const touchButtons = Object.fromEntries(
  [...document.querySelectorAll('.touch-button')].map((element) => [element.dataset.control, element]),
);
const keyboard = listenToKeyboard(playerInput, { onPause: togglePause });
const touch = listenToTouch(document, touchButtons, playerInput);

function releaseControls() {
  keyboard.releaseAll();
  touch.releaseAll();
  playerInput.releaseAll();
}

const showScreen = (name) => document.body.classList.toggle('on-title', name === 'title');

function startMatch() {
  releaseControls();
  panel.hide();
  showScreen('fight');
  renderer.showFight();
  session.startMatch();
}

function showTitle() {
  releaseControls();
  panel.hide();
  session.leave();
  showScreen('title');
  renderer.showTitle();
}

function resume() {
  releaseControls();
  panel.hide();
  session.setRunning(true);
}

function pause() {
  if (!session.running) return;
  session.setRunning(false);
  releaseControls();
  const actions = [
    ['Resume', resume],
    ['Restart', startMatch],
    ['Quit', showTitle],
  ];
  const switches = [
    { label: "X-Ray: show the shadow's prediction", value: settings.xray, onChange: (on) => change('xray', on) },
    { label: 'Reduce shake and flashes', value: settings.reducedEffects, onChange: (on) => change('reducedEffects', on) },
  ];
  panel.show('Paused', '', actions, { settings: switches });
}

function change(name, value) {
  settings[name] = value;
  saveSettings(settings);
  xray.setVisible(settings.xray);
}

function togglePause() {
  if (session.running) pause();
  else if (session.isPaused) resume();
}

session.onEvent((event) => {
  banner.react(event);
  if (event.type === 'guessChecked') shadowMind.reveal(event);
  if (event.type === 'roundStart') shadowMind.startRound();
  if (event.type !== 'matchEnd') return;
  session.finish();
  const [yours, theirs] = session.match.wins;
  const heading = event.winner === 0 ? 'You win' : 'Your shadow wins';
  const actions = [
    ['Rematch', startMatch],
    ['Title', showTitle],
  ];
  panel.show(heading, `Rounds: ${yours} to ${theirs}`, actions, { withControls: false });
});
session.onFrame(() => {
  hud.update(session.match);
  shadowMind.update(session.enemy);
  xray.update(session.enemy);
});

document.querySelector('#pause-button').addEventListener('click', pause);
window.addEventListener('blur', releaseControls);
document.addEventListener('visibilitychange', () => document.hidden && pause());
document.addEventListener('contextmenu', (event) => event.preventDefault()); // long press
document.addEventListener('gesturestart', (event) => event.preventDefault()); // pinch zoom on iPhone

const phoneUpright = window.matchMedia('(orientation: portrait) and (pointer: coarse)');
phoneUpright.addEventListener('change', () => phoneUpright.matches && pause());

// Touch buttons appear on touch devices, and give way when a keyboard is used.
const showTouchButtons = (visible) => document.body.classList.toggle('touch', visible);
showTouchButtons(window.matchMedia('(pointer: coarse)').matches);
window.addEventListener('touchstart', () => showTouchButtons(true), { passive: true });
window.addEventListener('keydown', () => showTouchButtons(false));

document.querySelector('#fight-button').addEventListener('click', startMatch);
window.addEventListener('keydown', (event) => {
  const isOnTitle = document.body.classList.contains('on-title') && !event.target.closest?.('button');
  if (isOnTitle && (event.code === 'Enter' || event.code === 'Space')) startMatch();
});
const renderer = startRenderer(document.querySelector('#stage'), session, settings);

// Wait for the title font, but never for long.
const fontsReady = Promise.all([document.fonts.load('900 1em "Big Shoulders"'), document.fonts.load('500 1em Barlow')]);
await Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 2000))]);
document.body.classList.remove('loading');

// Lets browser tests look inside. Removed from the published build.
if (import.meta.env.DEV) Object.assign(window, { mirrorRival: session, mirrorGame: renderer.game });
