// The end screen: who won, and what the shadow learned about the player. A fact
// with too little behind it arrives as null and is simply left out.

const NAMES = { APPROACH: 'Approach', RETREAT: 'Retreat', JUMP: 'Jump', PUNCH: 'Punch', BLOCK: 'Block' };
const DID = { APPROACH: 'moved in', RETREAT: 'backed off', JUMP: 'jumped', PUNCH: 'punched', BLOCK: 'blocked' };
const AFTER = { APPROACH: 'moving in', RETREAT: 'backing off', JUMP: 'a jump', BLOCK: 'a block', 'a landed punch': 'a punch that landed' };
const LUCK = 0.2; // one in five moves

// Someone still hammering the buttons must not start a rematch by accident.
const SETTLE_MS = 700;

export function createResults() {
  const screen = document.querySelector('#results');
  const facts = document.querySelector('#facts');
  const chart = document.querySelector('#accuracy');
  let settleTimer = 0;

  return {
    show({ won, rounds: [yours, theirs], report }) {
      screen.classList.toggle('won', won);
      document.querySelector('#results-title').textContent = won ? 'You win' : 'Your shadow wins';
      document.querySelector('#results-rounds').textContent = `Rounds: ${yours} to ${theirs}`;

      const { favourite, sequence, habit, fooled, accuracy } = report;
      facts.replaceChildren(
        ...[
          favourite && fact('Favourite move', NAMES[favourite.move], `${favourite.count} of ${favourite.total} moves`),
          sequence && fact('Most repeated', sequence.moves.map((move) => NAMES[move]).join(' › '), `${sequence.count} times`),
          habit && fact('Strongest habit', `After ${AFTER[habit.after] ?? habit.after} you ${DID[habit.move]}`, `${habit.count} of ${habit.chances} times`),
          fooled && fact('You fooled it', `${fooled.count} of ${fooled.total} times`, 'when it acted on a guess'),
        ].filter(Boolean),
      );
      if (!facts.childElementCount) facts.append(fact('Not much', 'You were too quick for it', 'Play longer to give it something to learn'));
      drawAccuracy(chart, accuracy);

      screen.hidden = false;
      screen.inert = true;
      settleTimer = setTimeout(() => {
        screen.inert = false;
        document.querySelector('#rematch').focus({ preventScroll: true });
      }, SETTLE_MS);
    },
    hide() {
      clearTimeout(settleTimer);
      screen.hidden = true;
    },
  };
}

function fact(label, statement, detail) {
  const make = (tag, content) => {
    const element = document.createElement(tag);
    element.append(...content);
    return element;
  };
  return make('li', [make('small', [label]), make('p', [make('strong', [statement]), ' ', make('span', [detail])])]);
}

function drawAccuracy(chart, accuracy) {
  const asText = ({ share }) => (share === null ? 'too few' : `${Math.round(share * 100)}%`);
  chart.setAttribute('aria-label', `Right guesses: ${accuracy.map((entry) => `round ${entry.round}, ${asText(entry)}`).join('; ')}. Pure luck would be 20%.`);
  const luck = document.createElement('i');
  luck.style.bottom = `${LUCK * 100}%`;
  luck.textContent = 'luck';
  const bars = accuracy.map((entry) => {
    const column = document.createElement('div');
    const bar = document.createElement('b');
    bar.style.height = `${(entry.share ?? 0) * 100}%`;
    const value = document.createElement('span');
    value.textContent = asText(entry);
    value.classList.toggle('few', entry.share === null);
    value.style.bottom = `${(entry.share ?? 0) * 100}%`;
    column.append(bar, value);
    column.dataset.round = `Round ${entry.round}`;
    return column;
  });
  chart.replaceChildren(luck, ...bars);
}
