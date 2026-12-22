// X-Ray: shows the sealed prediction and all five chances, for explaining the
// game to an audience. Playing with it on is unfair to the shadow.

import { MOVES } from '../mind/moves.js';

export function createXray() {
  const panel = document.querySelector('#xray');
  const status = document.querySelector('#xray-status');
  const rows = new Map(
    MOVES.map((move) => {
      const row = document.createElement('div');
      row.innerHTML = `<span>${move}</span><div><b></b></div><em></em>`;
      panel.append(row);
      return [move, { row, bar: row.querySelector('b'), number: row.querySelector('em') }];
    }),
  );
  let shownGuess = null;

  return {
    setVisible(visible) {
      panel.hidden = !visible;
    },
    update(enemy) {
      if (panel.hidden) return;
      const percent = (share) => `${Math.round(share * 100)}%`;
      status.textContent = enemy.isCountering
        ? 'countering now'
        : `${percent(enemy.guess.confidence)} sure, acts at ${percent(enemy.limits.confidenceNeeded)}`;
      if (enemy.guess === shownGuess) return;
      shownGuess = enemy.guess;
      for (const [move, { row, bar, number }] of rows) {
        const chance = shownGuess.chances[move];
        row.classList.toggle('top', move === shownGuess.move);
        bar.style.transform = `scaleX(${chance})`;
        number.textContent = percent(chance);
      }
    },
  };
}
