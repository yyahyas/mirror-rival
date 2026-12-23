// Full screen, where the browser allows it. iPhones do not, but a page added to
// the Home Screen opens full screen, so there the button explains how.

const page = document.documentElement;
const enter = page.requestFullscreen ?? page.webkitRequestFullscreen;
const alreadyFull = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)');

export function setUpFullScreen(button, explain) {
  const isFull = () => Boolean(document.fullscreenElement ?? document.webkitFullscreenElement);
  // Opened from the Home Screen: there is nothing left to gain.
  const isInstalled = alreadyFull.matches && !isFull();
  const isPhoneWithoutIt = !enter && 'standalone' in navigator && !navigator.standalone;
  button.hidden = isInstalled || !(enter || isPhoneWithoutIt);

  button.addEventListener('click', async () => {
    if (!enter) {
      explain();
      return;
    }
    try {
      if (isFull()) {
        await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
        return;
      }
      await enter.call(page);
      await screen.orientation?.lock?.('landscape');
    } catch {
      // Refused, or the screen cannot be locked: the game still plays in the window.
    }
  });
}
