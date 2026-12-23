// Saves the game for offline play, and brings in new versions. A new version
// downloads in the background and takes over only when `isGoodMoment` says so,
// because taking over reloads the page.

import { registerSW } from 'virtual:pwa-register';

export function createUpdates(isGoodMoment) {
  let isReady = false;
  const install = registerSW({
    onNeedRefresh() {
      isReady = true;
      installIfReady();
    },
  });

  function installIfReady() {
    if (!isReady || !isGoodMoment()) return;
    isReady = false;
    install();
  }

  return { installIfReady };
}
