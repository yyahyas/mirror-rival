// Keyboard controls. Keys are matched by position (event.code), so the layout
// feels the same on keyboards for other languages.

const CONTROLS = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'jump',
  ArrowUp: 'jump',
  Space: 'jump',
  KeyJ: 'punch',
  KeyK: 'block',
};

export function listenToKeyboard(playerInput, { onPause }) {
  const keysDown = new Set();

  function report() {
    playerInput.setHeld('keyboard', new Set([...keysDown].map((code) => CONTROLS[code])));
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && !event.repeat) {
      onPause();
      return;
    }
    // Leave browser shortcuts alone, and let keys work on a focused button or slider.
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('button, input')) return;
    if (!(event.code in CONTROLS)) return;
    event.preventDefault(); // stops arrows and Space from scrolling
    if (event.repeat) return;
    keysDown.add(event.code);
    report();
  });

  window.addEventListener('keyup', (event) => {
    if (keysDown.delete(event.code)) report();
  });

  return {
    releaseAll() {
      keysDown.clear();
    },
  };
}
