// Remembers the match for the "What your shadow learned" screen. It only writes
// down what happened: each of the player's moves, what came just before it, and
// whether the shadow guessed it.

const PLAYER = 0;
const SHADOW = 1;

export function createMatchLog() {
  let moves = []; // { round, move, after, correct, actedOn }
  let round = 1;
  let before = null; // the player's last move and how it went: { move, outcome }
  // The punch being thrown. It is only written down once it is visible, so what
  // came before it is noted at the start, and its outcome arrives a moment later.
  let swing = null;
  let wasHit = false;

  // What the player had just been through, in the words the screen will use.
  function situation() {
    if (wasHit) return 'being hit';
    if (!before) return null;
    return before.move === 'PUNCH' ? `a ${before.outcome} punch` : before.move;
  }

  return {
    get moves() {
      return moves;
    },
    react(event) {
      const { type, side } = event;
      if (type === 'matchStart') {
        moves = [];
      } else if (type === 'roundStart') {
        round = event.round;
        before = null;
        swing = null;
        wasHit = false;
      } else if (type === 'swing' && side === PLAYER) {
        swing = { move: 'PUNCH', outcome: 'missed', after: situation(), isWritten: false, wasCutShort: false };
      } else if (type === 'hit' && side === PLAYER) {
        wasHit = true;
        if (swing && !swing.isWritten) swing.wasCutShort = true;
      } else if (swing && side === SHADOW && (type === 'hit' || type === 'ko')) {
        swing.outcome = 'landed';
      } else if (swing && side === SHADOW && (type === 'block' || type === 'guardBreak')) {
        swing.outcome = 'blocked';
      } else if (type === 'guessChecked') {
        const { actual: move, correct, actedOn } = event;
        const isPunch = move === 'PUNCH';
        moves.push({ round, move, after: isPunch ? swing.after : situation(), correct, actedOn });
        before = isPunch ? swing : { move };
        if (isPunch) swing.isWritten = true;
        wasHit = isPunch && swing.wasCutShort;
      }
    },
  };
}
