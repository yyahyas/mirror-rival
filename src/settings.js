// The only thing the game saves: the player's settings.

const KEY = 'mirror-rival-settings';
const prefersLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const defaults = () => ({
  xray: false,
  reducedEffects: prefersLessMotion(),
  musicVolume: 0.7,
  soundVolume: 0.9,
  skipTutorial: false, // set once it has been finished or skipped
});

export function loadSettings() {
  try {
    return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return defaults(); // private browsing, or a damaged entry
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Saving is a convenience; the game works without it.
  }
}
