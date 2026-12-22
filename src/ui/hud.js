// Health, guard, wins and clock. The page is only touched when a value changes.

import { GUARD, MATCH, STEPS_PER_SECOND } from '../config/balance.js';

export function createHud() {
  const clock = document.querySelector('#clock');
  const sides = ['.player', '.enemy'].map((selector) => {
    const root = document.querySelector(`#hud ${selector}`);
    return {
      health: root.querySelector('.health'),
      healthBars: root.querySelectorAll('.health b'),
      guard: root.querySelector('.guard'),
      guardBar: root.querySelector('.guard b'),
      wins: root.querySelectorAll('.wins i'),
    };
  });
  const shown = new Map();

  function whenChanged(key, value, apply) {
    if (shown.get(key) === value) return;
    shown.set(key, value);
    apply(value);
  }

  return {
    update(match) {
      whenChanged('clock', Math.ceil(match.clock / STEPS_PER_SECOND), (seconds) => (clock.textContent = seconds));

      match.fighters.forEach((fighter, side) => {
        const parts = sides[side];
        whenChanged(`health${side}`, fighter.health, (health) => {
          parts.health.setAttribute('aria-valuenow', health);
          for (const bar of parts.healthBars) bar.style.transform = `scaleX(${health / MATCH.health})`;
        });
        whenChanged(`guard${side}`, Math.round(fighter.guard), (guard) => {
          parts.guard.setAttribute('aria-valuenow', guard);
          parts.guardBar.style.transform = `scaleX(${guard / GUARD.max})`;
        });
        whenChanged(`broken${side}`, fighter.state === 'guardBroken', (broken) => parts.guard.classList.toggle('broken', broken));
        whenChanged(`wins${side}`, match.wins[side], (wins) => {
          parts.wins.forEach((mark, index) => mark.classList.toggle('won', index < wins));
        });
      });
    },
  };
}
