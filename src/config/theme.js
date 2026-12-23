// Colours and display settings. The page's CSS reads the same colours, so each
// one is defined only here. Blue-black glass, one colour for each fighter, and
// white for text: nothing else.

export const COLORS = {
  background: '#05060d',
  wall: '#0b0d1c',
  line: '#2b3263',
  glass: '#6f7fd6',
  ink: '#eef1ff',
  quietInk: '#a3a9cf',
  player: '#3fe0ff',
  enemy: '#ff3b5c',
};

// How each fighter is painted: outline, lit side, shaded side, and the light it
// gives off. The shadow is the same body with the light turned down.
export const PLAYER_LOOK = { edge: 0x8ff1ff, light: 0x4fd8f5, dark: 0x0a3a55, glow: 0x1fb4e0 };
export const ENEMY_LOOK = { edge: 0xff4766, light: 0x4a1226, dark: 0x0b0409, glow: 0xd11f45 };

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
