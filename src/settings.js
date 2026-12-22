// The only thing the game saves: the player's settings.

const KEY = 'mirror-rival-settings';
const DEFAULTS = { xray: false };

export function loadSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS }; // private browsing, or a damaged entry
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Saving is a convenience; the game works without it.
  }
}
