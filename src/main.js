// Connects the parts: input -> session (rules and enemy) -> screen and menus.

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

function startMatch() {
  releaseControls();
  panel.hide();
  session.startMatch();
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
  const setting = { label: "X-Ray: show the shadow's prediction", value: settings.xray, onChange: setXray };
  const actions = [
    ['Resume', resume],
    ['Restart match', startMatch],
  ];
  panel.show('Paused', '', actions, { setting });
}

function setXray(visible) {
  settings.xray = visible;
  saveSettings(settings);
  xray.setVisible(visible);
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
  panel.show(heading, `Rounds: ${yours} to ${theirs}`, [['Rematch', startMatch]], { withControls: false });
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

startRenderer(document.querySelector('#stage'), session);
document.body.classList.remove('loading'); // first, because a hidden button cannot take focus
panel.show('Mirror Rival', 'Your reflection learns how you fight. Stop being predictable.', [['Fight', startMatch]]);

// Lets browser tests read the fight. Removed from the published build.
if (import.meta.env.DEV) window.mirrorRival = session;
