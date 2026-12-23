// Connects the parts: input -> session (rules and enemy) -> screen, sound and menus.

import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/big-shoulders/latin-900.css';
import { createAudio } from './audio/audio.js';
import { createSoundtrack } from './audio/soundtrack.js';
import { applyThemeToPage } from './config/theme.js';
import { listenToKeyboard } from './input/keyboard.js';
import { createPlayerInput } from './input/playerInput.js';
import { listenToTouch } from './input/touch.js';
import { createMatchLog } from './mind/matchLog.js';
import { createReport } from './mind/matchReport.js';
import { startRenderer } from './render/game.js';
import { createSession } from './session.js';
import { loadSettings, saveSettings } from './settings.js';
import { createBanner } from './ui/banner.js';
import { setUpFullScreen } from './ui/fullScreen.js';
import { createHud } from './ui/hud.js';
import { createLessonView } from './ui/lessonView.js';
import { createPanel } from './ui/panel.js';
import { createResults } from './ui/results.js';
import { createShadowMind } from './ui/shadowMind.js';
import { createXray } from './ui/xray.js';
import './ui/style.css';
import { createUpdates } from './updates.js';

applyThemeToPage();

const settings = loadSettings();
const playerInput = createPlayerInput();
const session = createSession(playerInput.readCommand);
const matchLog = createMatchLog();
const audio = createAudio(settings);
const soundtrack = createSoundtrack(audio);
const hud = createHud();
const banner = createBanner();
const panel = createPanel();
const results = createResults();
const shadowMind = createShadowMind();
const xray = createXray();
xray.setVisible(settings.xray);

const touchButtons = Object.fromEntries(
  [...document.querySelectorAll('.touch-button')].map((element) => [element.dataset.control, element]),
);
const lessonView = createLessonView(touchButtons);
const keyboard = listenToKeyboard(playerInput, { onPause: togglePause });
const touch = listenToTouch(document, touchButtons, playerInput);

function change(name, value) {
  settings[name] = value;
  saveSettings(settings);
  xray.setVisible(settings.xray);
  audio.applyVolumes();
}

function releaseControls() {
  keyboard.releaseAll();
  touch.releaseAll();
  playerInput.releaseAll();
}

// screen: 'title', 'lesson', 'fight' or 'results'. Every change starts clean.
function show(screen) {
  releaseControls();
  panel.hide();
  results.hide();
  lessonView.reset();
  audio.setQuiet(false);
  document.body.classList.toggle('on-title', screen === 'title');
  document.body.classList.toggle('in-lesson', screen === 'lesson');
  document.body.classList.toggle('on-results', screen === 'results');
}

function startMatch() {
  show('fight');
  renderer.showFight();
  session.startMatch();
}

function startLesson() {
  show('lesson');
  renderer.showFight();
  session.startLesson();
}

function showTitle() {
  session.leave();
  show('title');
  renderer.showTitle();
  audio.setMood('title');
  updates.installIfReady();
}

function skipLesson() {
  change('skipTutorial', true);
  startMatch();
}

function resume() {
  releaseControls();
  panel.hide();
  audio.setQuiet(false);
  session.setRunning(true);
}

function pause() {
  if (!session.running) return;
  session.setRunning(false);
  releaseControls();
  audio.setQuiet(true);
  const actions = [
    ['Resume', resume],
    session.lesson ? ['Skip tutorial', skipLesson] : ['Restart', startMatch],
    ['Quit', showTitle],
  ];
  const slider = (label, name, onRelease) => ({ label, value: settings[name], onChange: (value) => change(name, value), onRelease });
  const toggle = (label, name) => ({ label, value: settings[name], onChange: (value) => change(name, value) });
  panel.show('Paused', '', actions, [
    slider('Music', 'musicVolume'),
    slider('Sounds', 'soundVolume', () => audio.play('block')),
    toggle('X-Ray: see its prediction', 'xray'),
    toggle('Reduce shake and flashes', 'reducedEffects'),
  ]);
}

function togglePause() {
  if (session.running) pause();
  else if (session.isPaused) resume();
}

function finishLesson() {
  session.finish();
  change('skipTutorial', true);
  const message = 'It counted your moves, guessed the next one, and raised its guard before you punched. To win, stop being predictable.';
  panel.show('It saw that coming', message, [
    ['Fight', startMatch],
    ['Title', showTitle],
  ]);
}

function finishMatch(winner) {
  session.finish();
  show('results');
  results.show({ won: winner === 0, rounds: session.match.wins, report: createReport(matchLog.moves) });
}

session.onEvent((event) => {
  matchLog.react(event);
  banner.react(event);
  soundtrack.react(event);
  if (event.type === 'guessChecked') shadowMind.reveal(event);
  if (event.type === 'roundStart' || event.type === 'lessonStart') shadowMind.startRound();
  if (event.type === 'matchEnd') finishMatch(event.winner);
});
session.onFrame(() => {
  hud.update(session.match);
  shadowMind.update(session.enemy);
  xray.update(session.enemy);
  if (session.running) soundtrack.followFeet(session.match.fighters);
  if (!session.lesson || !session.running) return;
  lessonView.update(session.lesson);
  if (session.lesson.isDone) finishLesson();
});

document.addEventListener('click', (event) => event.target.closest('button') && audio.play('menu'), { capture: true });
const onClick = (id, action) => document.querySelector(id).addEventListener('click', action);
const startPlaying = () => (settings.skipTutorial ? startMatch() : startLesson());
onClick('#fight-button', startPlaying);
onClick('#learn-button', startLesson);
onClick('#skip-button', skipLesson);
onClick('#pause-button', pause);
onClick('#rematch', startMatch);
onClick('#results-quit', showTitle);
setUpFullScreen(document.querySelector('#full-button'), () =>
  panel.show('Play full screen', 'In Safari, tap Share, then "Add to Home Screen". Open Mirror Rival from there and it fills the screen, even with no internet.', [
    ['Got it', () => panel.hide()],
  ]),
);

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
window.addEventListener('keydown', (event) => {
  showTouchButtons(false);
  if (event.target.closest?.('button') || !document.querySelector('#panel').hidden || event.repeat) return;
  const isOnTitle = document.body.classList.contains('on-title');
  if (isOnTitle && (event.code === 'Enter' || event.code === 'Space')) startPlaying();
  else if (session.lesson && session.running && event.code === 'Enter') skipLesson();
});

const updates = createUpdates(() => document.body.classList.contains('on-title') && document.querySelector('#panel').hidden);
const renderer = startRenderer(document.querySelector('#stage'), session, settings);

// Wait for the title font, but never for long.
const fontsReady = Promise.all([document.fonts.load('900 1em "Big Shoulders"'), document.fonts.load('500 1em Barlow')]);
await Promise.race([fontsReady, new Promise((resolve) => setTimeout(resolve, 2000))]);
document.body.classList.remove('loading');
audio.prepare().catch(() => {}); // the game is complete without sound

// Lets browser tests look inside. Removed from the published build.
if (import.meta.env.DEV) Object.assign(window, { mirrorRival: session, mirrorGame: renderer.game, mirrorAudio: audio });
