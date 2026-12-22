// Colours and display settings. The page's CSS reads the same colours, so each
// one is defined only here.

export const COLORS = {
  background: '#07070f',
  wall: '#0d0e1c',
  floor: '#10122a',
  line: '#2a2f5c',
  ink: '#e9ecff',
  quietInk: '#9aa0c8',
  player: '#3fe0ff',
  enemy: '#ff4365',
};

// Sharpness is limited to this many drawn pixels, so high-density phones do not
// have to fill more of the screen than they can keep up with.
export const MAX_CANVAS_PIXELS = 2_200_000;

export function applyThemeToPage() {
  for (const [name, color] of Object.entries(COLORS)) {
    document.documentElement.style.setProperty(`--${name}`, color);
  }
}

export function toNumber(color) {
  return Number.parseInt(color.slice(1), 16);
}
