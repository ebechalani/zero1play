// Shapes and stamps: they follow the finger on a sheet of their own and stay where it lets go.
import { INKS } from './inks.ts';
import { distance, type Point } from './line.ts';
import type { Stroke, Surface } from './brushes.ts';
import type { ColorId } from './palette.ts';
import { OUTLINES, SHAPE_RADIUS, type ShapeId } from './shapes.ts';
import { turned, type Turn } from './symmetry.ts';

type Draw = (ctx: CanvasRenderingContext2D, at: Point, turn: Turn) => void;
interface Placement {
  draw: Draw;
  /** From its middle to its edge. */
  radius: number;
}

/** `place` gets where the finger came down and where it is now. */
function beginPlacing(surface: Surface, preview: CanvasRenderingContext2D, middleOf: (start: Point, now: Point) => Point, place: (start: Point, now: Point) => Placement): Stroke {
  const { ctx, middle, turns, mark } = surface;
  let start: Point | null = null;
  let now: Point | null = null;
  const show = (on: CanvasRenderingContext2D, isFinal: boolean) => {
    if (!start || !now) return;
    const { draw, radius } = place(start, now);
    for (const turn of turns) {
      const at = turned(turn, middleOf(start, now), middle);
      on.save();
      draw(on, at, turn);
      on.restore();
      if (isFinal) mark(at, radius * 1.5 + 2);
    }
  };
  const wipe = () => preview.clearRect(0, 0, preview.canvas.width, preview.canvas.height);
  return {
    add(point) {
      start ??= point;
      now = point;
      wipe();
      show(preview, false);
    },
    hold() {},
    end() {
      wipe();
      show(ctx, true);
    },
  };
}

const outlines = new Map<ShapeId, Path2D>();
const pathOf = (shape: ShapeId) => {
  let path = outlines.get(shape);
  if (!path) outlines.set(shape, (path = new Path2D(OUTLINES[shape])));
  return path;
};

/** A shape grows around the place where the finger came down. A tap makes a small one. */
export function beginShape(surface: Surface, preview: CanvasRenderingContext2D, shape: ShapeId, color: ColorId, tap: number): Stroke {
  const { light, base, deep } = INKS[color];
  const path = pathOf(shape);
  return beginPlacing(surface, preview, (start) => start, (start, now) => {
    const pulled = distance(start, now);
    const radius = pulled < tap * 0.5 ? tap : Math.max(tap * 0.5, pulled);
    const scale = radius / SHAPE_RADIUS;
    const draw: Draw = (ctx, { x, y }, [a, b, c, d]) => {
      const turnTo = (dx: number, dy: number) => ctx.setTransform(a * scale, b * scale, c * scale, d * scale, x + dx, y + dy);
      turnTo(0, 0);
      ctx.fillStyle = deep;
      ctx.fill(path);
      ctx.clip(path);
      // The light comes from the upper left, also in a mirror.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const glow = ctx.createRadialGradient(x - radius * 0.4, y - radius * 0.5, 0, x - radius * 0.4, y - radius * 0.5, radius * 1.1);
      glow.addColorStop(0, light);
      glow.addColorStop(0.75, base);
      ctx.fillStyle = glow;
      turnTo(-radius * 0.07, -radius * 0.08);
      ctx.fill(path);
    };
    return { draw, radius: radius * 1.1 };
  });
}

/** A stamp lies under the finger until it is lifted. `size` is its longer side. */
export function beginStamp(surface: Surface, preview: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, size: number): Stroke {
  const scale = size / Math.max(image.width, image.height);
  const [width, height] = [image.width * scale, image.height * scale];
  const draw: Draw = (ctx, { x, y }, [a, b, c, d]) => {
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(a, b, c, d, x, y);
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
  };
  return beginPlacing(surface, preview, (_, now) => now, () => ({ draw, radius: size / 2 }));
}
