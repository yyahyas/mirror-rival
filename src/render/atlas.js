// Packs many small drawings into one texture, so the graphics chip can draw a
// whole scene in a few batches. Everything is painted once, at start-up.

const GAP = 3;

// Fighters are painted at twice their size, so they stay sharp on large screens.
export const FIGHTER_SCALE = 2;

export function createAtlas(width, height, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Keeps the canvas in main memory. Drawing it on the graphics chip makes a freshly
  // opened browser prepare its own drawing programs first, which takes a second.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const frames = [];
  let x = GAP;
  let y = GAP;
  let rowHeight = 0;

  return {
    // `box` is the drawing's extent in world units around its pivot. `paint`
    // draws with (0, 0) at the pivot.
    add(name, box, paint) {
      const w = Math.ceil((box.right - box.left) * scale);
      const h = Math.ceil((box.bottom - box.top) * scale);
      if (x + w + GAP > width) {
        x = GAP;
        y += rowHeight + GAP;
        rowHeight = 0;
      }
      if (y + h + GAP > height) throw new Error(`No room in the texture for ${name}`);

      context.save();
      context.beginPath();
      context.rect(x, y, w, h);
      context.clip();
      context.translate(x - box.left * scale, y - box.top * scale);
      context.scale(scale, scale);
      paint(context);
      context.restore();

      frames.push({ name, x, y, w, h, pivotX: (-box.left * scale) / w, pivotY: (-box.top * scale) / h });
      x += w + GAP;
      rowHeight = Math.max(rowHeight, h);
    },

    // Phaser keeps the canvas, so it can reload the texture by itself if a phone
    // throws away its graphics memory. (Its addCanvas method would also copy every
    // pixel back for editing, which takes about two seconds.)
    register(textures, key) {
      const texture = textures.create(key, canvas);
      for (const { name, x: left, y: top, w, h, pivotX, pivotY } of frames) {
        const frame = texture.add(name, 0, left, top, w, h);
        frame.customPivot = true;
        frame.pivotX = pivotX;
        frame.pivotY = pivotY;
      }
    },
  };
}

// Draws only the blurred shadow of a shape. (Safari has no canvas blur filter, but
// every browser has shadows.)
export function paintBlurred(context, blur, trace, color = '#fff') {
  const { a: scale } = context.getTransform();
  const away = 4000;
  context.save();
  context.shadowColor = color;
  context.shadowBlur = blur * scale;
  context.shadowOffsetX = away * scale;
  context.translate(-away, 0);
  trace(context);
  context.fillStyle = color;
  context.fill();
  context.restore();
}
