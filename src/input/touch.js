// Touch controls. On every touch event the pressed buttons are worked out again
// from the full list of fingers on the screen. Nothing is remembered between
// events, so a button cannot stick when a finger slides off or a call interrupts.

const FORGIVENESS = 14; // CSS pixels around a button that still count as the button

export function listenToTouch(area, buttons, playerInput) {
  function update(event) {
    // Menus still need normal taps and drags; everything else must not scroll or zoom.
    if (!event.target.closest?.('button, label') && event.cancelable) event.preventDefault();

    const held = new Set();
    for (const touch of event.touches) {
      const control = controlAt(buttons, touch.clientX, touch.clientY);
      if (control) held.add(control);
    }
    show(held);
    playerInput.setHeld('touch', held);
  }

  function show(held) {
    for (const [control, element] of Object.entries(buttons)) element.classList.toggle('lit', held.has(control));
  }

  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    area.addEventListener(type, update, { passive: false });
  }

  return {
    releaseAll() {
      show(new Set());
    },
  };
}

// The nearest button within reach, so two close buttons never fire together.
function controlAt(buttons, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const [control, element] of Object.entries(buttons)) {
    const box = element.getBoundingClientRect();
    if (box.width === 0) continue; // hidden
    const distance = Math.hypot(x - (box.left + box.width / 2), y - (box.top + box.height / 2));
    if (distance <= box.width / 2 + FORGIVENESS && distance < bestDistance) {
      best = control;
      bestDistance = distance;
    }
  }
  return best;
}
