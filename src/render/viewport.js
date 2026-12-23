// Works out how the 1280 x 720 play area fits any screen: always fully visible,
// never stretched, with extra room showing more background instead of black bars.

import { ARENA } from '../config/balance.js';
import { MAX_CANVAS_PIXELS } from '../config/theme.js';

export function fitView(cssWidth, cssHeight, pixelRatio) {
  // CSS pixels per world unit, set by whichever side is tighter.
  const unit = Math.min(cssWidth / ARENA.width, cssHeight / ARENA.height);
  // Drawn pixels per CSS pixel.
  const density = Math.min(pixelRatio, Math.sqrt(MAX_CANVAS_PIXELS / (cssWidth * cssHeight)));
  const canvasWidth = Math.round(cssWidth * density);
  return {
    unit,
    canvasScale: cssWidth / canvasWidth, // shows the canvas at exactly the page's width
    canvasWidth,
    canvasHeight: Math.round(cssHeight * density),
    zoom: unit * density,
  };
}
