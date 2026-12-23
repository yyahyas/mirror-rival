// The large words in the middle of the screen: round number, FIGHT, K.O.

const FIGHT_SHOWN_MS = 700;

export function createBanner() {
  const element = document.querySelector('#banner');
  let hideTimer = 0;

  function show(text, forMs) {
    clearTimeout(hideTimer);
    element.textContent = text;
    element.classList.remove('arriving');
    void element.offsetWidth; // restarts the entrance
    element.classList.toggle('arriving', text !== '');
    if (forMs) hideTimer = setTimeout(() => (element.textContent = ''), forMs);
  }

  return {
    react(event) {
      if (event.type === 'roundStart') show(`Round ${event.round}`);
      if (event.type === 'fight') show('Fight!', FIGHT_SHOWN_MS);
      if (event.type === 'roundEnd' && event.winner === 'tie') show('Draw! Play it again');
      else if (event.type === 'roundEnd') show(event.reason === 'ko' ? 'K.O.' : 'Time!');
      if (event.type === 'matchEnd') show('');
    },
  };
}
