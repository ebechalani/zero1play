// How the tools leave their colour on the canvas. Everything is drawn once, piece by piece, while the finger moves.
import { createRng } from '@zero1/core';
import { createSmoother, distance, tailOf, type Point } from './line.ts';
import { INKS, RAINBOW, type Ink } from './inks.ts';
import type { ToolId } from './logic.ts';
import type { ColorId } from './palette.ts';
import { turned, type Turn } from './symmetry.ts';

export interface Surface {
  ctx: CanvasRenderingContext2D;
  middle: Point;
  turns: Turn[];
  /** Remembers that something was painted around here. */
  mark(at: Point, radius: number): void;
}

/** One line, from putting a tool down until it is lifted. */
export interface Stroke {
  add(point: Point): void;
  /** Time goes by while the tool is down. Only a spray can uses it. */
  hold(seconds: number): void;
  end(): void;
}

export interface StrokeOptions {
  tool: Extract<ToolId, 'paint' | 'crayon' | 'spray' | 'rainbow' | 'eraser'>;
  color: ColorId;
  /** Thickness in pixels of the canvas. */
  width: number;
  seed: number;
}

const FULL = Math.PI * 2;

/** Draws one line through some points. A single point becomes a dot. */
function draw(ctx: CanvasRenderingContext2D, line: Point[], width: number, color: string | CanvasPattern, dx = 0, dy = 0): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  // It begins a hair beside its first point: browsers do not draw a line without any length, and a touch has to make a dot.
  ctx.moveTo(line[0].x + dx - 0.1, line[0].y + dy);
  for (const { x, y } of line) ctx.lineTo(x + dx, y + dy);
  ctx.stroke();
}

/** What one part of the mirror does with the next points of the line. */
type Hand = (points: Point[]) => void;
type Brush = (surface: Surface, options: StrokeOptions) => Hand;

/** Thick, shiny paint, like out of a tube: a shade below, the colour, and a light along its upper left side. */
const paint: Brush = ({ ctx }, { color, width }) => {
  const { deep, base, light } = INKS[color];
  let line: Point[] = [];
  return (points) => {
    draw(ctx, [line.at(-1) ?? points[0], ...points], width, deep);
    // The round end of the new piece lies on top of the last one, so that gets its colour and its light again.
    draw(ctx, [...tailOf(line, width * 0.75), ...points], width * 0.86, base, -width * 0.05, -width * 0.05);
    line = [...line, ...points];
    draw(ctx, line, width * 0.12, light, -width * 0.22, -width * 0.22);
    line = tailOf(line, width * 1.8);
  };
};

const grains = new Map<string, CanvasPattern>();
/** Wax on rough paper. The grains are opaque, so painting twice over a place changes nothing. */
function grainOf(ctx: CanvasRenderingContext2D, color: ColorId, scale: number): CanvasPattern {
  const key = `${color} ${scale}`;
  let grain = grains.get(key);
  if (!grain) {
    const { base, wax, deep } = INKS[color];
    const size = 128 * scale;
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const pen = tile.getContext('2d')!;
    pen.fillStyle = base;
    pen.fillRect(0, 0, size, size);
    pen.lineCap = 'round';
    const rng = createRng(11);
    for (let i = 0; i < 900; i++) {
      const [x, y, length] = [rng.next() * size, rng.next() * size, (0.5 + rng.next() * 2.6) * scale];
      pen.strokeStyle = i % 6 === 0 ? deep : wax;
      pen.globalAlpha = i % 6 === 0 ? 0.22 : 0.35 + rng.next() * 0.5;
      pen.lineWidth = (0.5 + rng.next() * 1.3) * scale;
      // Across the edge of a tile the grain goes on at its other side.
      for (const dx of [0, -size, size]) {
        for (const dy of [0, -size, size]) {
          pen.beginPath();
          pen.moveTo(x + dx, y + dy);
          pen.lineTo(x + dx + length, y + dy - length * 0.5);
          pen.stroke();
        }
      }
    }
    grain = ctx.createPattern(tile, 'repeat')!;
    grains.set(key, grain);
  }
  return grain;
}

const crayon: Brush = ({ ctx }, { color, width, seed }) => {
  const grain = grainOf(ctx, color, width > 26 ? 2 : 1);
  const { next } = createRng(seed);
  let last: Point | undefined;
  return (points) => {
    // Never quite the same thickness, as with a real crayon.
    for (const point of points) {
      draw(ctx, [last ?? point, point], width * (0.86 + next() * 0.2), grain);
      last = point;
    }
  };
};

/** Bands side by side. They follow the direction of the hand a little late, so that they swing around corners. */
const rainbow: Brush = ({ ctx }, { width }) => {
  const band = width / RAINBOW.length;
  let last: Point | null = null;
  let ahead: Point | null = null;
  /** The last places of all bands. */
  let edges: Point[][] = [];
  return (points) => {
    for (const point of points) {
      if (!last) {
        last = point;
        // Until it moves, it is a round one.
        RAINBOW.forEach((color, i) => draw(ctx, [point], width * (1 - i / RAINBOW.length), color));
        continue;
      }
      const length = distance(last, point);
      if (length < 0.01) continue;
      const step = { x: (point.x - last.x) / length, y: (point.y - last.y) / length };
      const share: number = ahead ? Math.min(1, length / (width * 0.35)) : 1;
      const mix: Point = ahead ? { x: ahead.x + (step.x - ahead.x) * share, y: ahead.y + (step.y - ahead.y) * share } : step;
      const size = Math.hypot(mix.x, mix.y) || 1;
      ahead = { x: mix.x / size, y: mix.y / size };
      const { x, y } = ahead;
      const from = last;
      edges = RAINBOW.map((_, i) => {
        const aside = (i + 0.5) * band - width / 2;
        const at = (middle: Point) => ({ x: middle.x - y * aside, y: middle.y + x * aside });
        return [...(edges[i] ?? [at(from)]), at(point)];
      });
      last = point;
    }
    if (edges.length === 0) return;
    // Straight ends: round ones would lie on the bands next to them, and the edge would look like a saw.
    ctx.lineCap = 'butt';
    RAINBOW.forEach((color, i) => draw(ctx, edges[i], band * 1.2, color));
    ctx.lineCap = 'round';
    edges = edges.map((edge) => edge.slice(-3));
  };
};

const eraser: Brush = ({ ctx }, { width }) => {
  let last: Point | undefined;
  return (points) => {
    ctx.globalCompositeOperation = 'destination-out';
    draw(ctx, [last ?? points[0], ...points], width, '#000');
    ctx.globalCompositeOperation = 'source-over';
    last = points.at(-1);
  };
};

const BRUSHES = { paint, crayon, rainbow, eraser };
/** So much wider than a line of paint. */
const WIDER = { paint: 1, crayon: 0.8, rainbow: 1.7, eraser: 1.5, spray: 3.2 };
/** Drops of a spray can in a second. */
const DROPS = 420;

export function beginStroke(surface: Surface, options: StrokeOptions): Stroke {
  const { ctx, middle, turns, mark } = surface;
  const width = options.width * WIDER[options.tool];
  ctx.lineCap = ctx.lineJoin = 'round';
  if (options.tool === 'spray') return beginSpray(surface, INKS[options.color], width / 2, options.seed);

  const hands = turns.map((turn) => [turn, BRUSHES[options.tool as keyof typeof BRUSHES](surface, { ...options, width })] as const);
  const smoother = createSmoother(Math.max(1.5, width * 0.09));
  const lay = (points: Point[]) => {
    if (points.length === 0) return;
    for (const [turn, hand] of hands) {
      const line = points.map((point) => turned(turn, point, middle));
      for (const point of line) mark(point, width * 0.75 + 2);
      hand(line);
    }
  };
  return { add: (point) => lay(smoother.add(point)), hold() {}, end: () => lay(smoother.end()) };
}

function beginSpray({ ctx, middle, turns, mark }: Surface, { base, light }: Ink, radius: number, seed: number): Stroke {
  const { next } = createRng(seed);
  let at: Point | null = null;
  let due = 0;
  const puff = (count: number, place: Point) => {
    for (let i = 0; i < count; i++) {
      // Closer to the middle there are more of them.
      const [angle, far, size] = [next() * FULL, radius * next() ** 0.75, radius * (0.02 + next() ** 3 * 0.06) + 0.6];
      const drop = { x: place.x + Math.cos(angle) * far, y: place.y + Math.sin(angle) * far };
      ctx.fillStyle = next() < 0.12 ? light : base;
      ctx.beginPath();
      for (const turn of turns) {
        const { x, y } = turned(turn, drop, middle);
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, FULL);
      }
      ctx.fill();
    }
    for (const turn of turns) mark(turned(turn, place, middle), radius * 1.1 + 2);
  };
  return {
    add(point) {
      const from = at ?? point;
      // A fast can sprays along its way as well.
      const puffs = Math.max(1, Math.ceil(distance(from, point) / (radius * 0.4)));
      for (let i = 1; i <= puffs; i++) puff(at ? 6 : 26, { x: from.x + ((point.x - from.x) * i) / puffs, y: from.y + ((point.y - from.y) * i) / puffs });
      at = point;
    },
    hold(seconds) {
      if (!at) return;
      due += seconds * DROPS;
      puff(Math.floor(due), at);
      due %= 1;
    },
    end() {},
  };
}
