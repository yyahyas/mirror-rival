// The two loose tails of the headband. Each is a chain of points that follows the
// head, so it whips and settles by itself. It only looks good; it has no effect
// on the fight.

const LINKS = 6;
const LINK_LENGTH = 11;
const GRAVITY = 620;
const DRAG = 3.4;

export function createRibbon(droop) {
  let points = null;

  return {
    snap() {
      points = null;
    },
    // Returns the chain's points, starting at the knot behind the head.
    step(x, y, facing, seconds, time) {
      points ??= Array.from({ length: LINKS + 1 }, (_, i) => ({ x: x - facing * i * 8, y: y + i * 6, vx: 0, vy: 0 }));
      points[0].x = x;
      points[0].y = y;
      if (seconds <= 0) return points;

      for (let i = 1; i <= LINKS; i += 1) {
        const point = points[i];
        const flutter = Math.sin(time * 7 - i * 0.9 + droop * 3) * 150;
        point.vx += (-facing * 250 - point.vx * DRAG) * seconds;
        point.vy += (GRAVITY * droop + flutter - point.vy * DRAG) * seconds;
        const oldX = point.x;
        const oldY = point.y;
        point.x += point.vx * seconds;
        point.y += point.vy * seconds;

        // Keep each link the same length, pulling only the later point.
        const before = points[i - 1];
        const length = Math.hypot(point.x - before.x, point.y - before.y) || 1;
        point.x = before.x + ((point.x - before.x) / length) * LINK_LENGTH;
        point.y = before.y + ((point.y - before.y) / length) * LINK_LENGTH;
        point.vx = clamp((point.x - oldX) / seconds);
        point.vy = clamp((point.y - oldY) / seconds);
      }
      return points;
    },
  };
}

function clamp(speed) {
  return Math.min(900, Math.max(-900, speed));
}
