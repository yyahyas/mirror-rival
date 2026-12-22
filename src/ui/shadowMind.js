// The Shadow Mind panel: a sealed card with live confidence. When the player
// acts, the card flips to show what was predicted and whether it was right.

const SHOWN_MS = { quiet: 450, important: 1000 };

export function createShadowMind() {
  const panel = document.querySelector('#mind');
  const card = panel.querySelector('.card');
  const front = panel.querySelector('.front');
  const percent = panel.querySelector('.percent');
  const meter = panel.querySelector('.meter b');
  const needed = panel.querySelector('.meter i');
  let faceUpUntil = 0;
  let isImportant = false;
  let shownConfidence = null;

  function seal() {
    faceUpUntil = 0;
    isImportant = false;
    panel.className = 'sealed';
  }

  return {
    // result: { guess, correct, actedOn }
    reveal({ guess, correct, actedOn }) {
      // Do not let a minor guess cover up a big moment.
      if (isImportant && !actedOn && performance.now() < faceUpUntil) return;
      isImportant = actedOn;
      faceUpUntil = performance.now() + (actedOn ? SHOWN_MS.important : SHOWN_MS.quiet);
      front.textContent = guess.move;
      panel.className = `${correct ? 'right' : 'wrong'} ${actedOn ? 'acted' : ''}`;
      card.style.animation = 'none';
      void card.offsetWidth; // restarts the flip when two reveals follow closely
      card.style.animation = '';
      if (actedOn) percent.textContent = correct ? 'Read you!' : 'Fooled!';
      shownConfidence = null;
    },

    update(enemy) {
      if (faceUpUntil && performance.now() >= faceUpUntil) seal();
      const confidence = Math.round(enemy.guess.confidence * 100);
      needed.style.left = `${enemy.limits.confidenceNeeded * 100}%`;
      if (confidence === shownConfidence || isImportant) return;
      shownConfidence = confidence;
      percent.textContent = `${confidence}% sure`;
      meter.style.transform = `scaleX(${confidence / 100})`;
      panel.classList.toggle('sure', enemy.guess.confidence >= enemy.limits.confidenceNeeded);
    },

    startRound: seal,
  };
}
