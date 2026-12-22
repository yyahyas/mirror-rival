// Joins every way of controlling the player into one command per game step.
// Each source reports the full set of controls it is holding right now.

const EMPTY = new Set();

export function createPlayerInput() {
  const heldBySource = new Map();
  const pressed = new Set(); // since the last read, so a very quick tap still counts
  let lastDirection = 0;

  function isHeld(control) {
    for (const held of heldBySource.values()) if (held.has(control)) return true;
    return false;
  }

  return {
    // controls: a Set of 'left', 'right', 'jump', 'punch', 'block'
    setHeld(source, controls) {
      const before = heldBySource.get(source) ?? EMPTY;
      for (const control of controls) {
        if (before.has(control)) continue;
        pressed.add(control);
        if (control === 'left') lastDirection = -1;
        if (control === 'right') lastDirection = 1;
      }
      heldBySource.set(source, new Set(controls));
    },

    // Used when the page loses focus or the game pauses, so nothing sticks.
    releaseAll() {
      heldBySource.clear();
      pressed.clear();
    },

    readCommand() {
      const left = isHeld('left') || pressed.has('left');
      const right = isHeld('right') || pressed.has('right');
      const command = {
        move: left && right ? lastDirection : Number(right) - Number(left),
        block: isHeld('block') || pressed.has('block'),
        jump: pressed.has('jump'),
        punch: pressed.has('punch'),
      };
      pressed.clear();
      return command;
    },
  };
}
