// Draws the curves of the wheels on a canvas.
import { INKS } from './inks.ts';
import type { ColorId } from './palette.ts';
import { penAt, type Curve, type Stroke } from './wheels.ts';

/** Angle between two points of a curve. */
const FINE = 0.035;
/** Half of the paper, when the ring has the size 1. */
export interface Paper {
  ctx: CanvasRenderingContext2D;
  /** Pixels of the radius of the ring. */
  radius: number;
}

/** A piece of a curve: a thick line with a light on it, like a string of candy. */
export function drawPiece({ ctx, radius }: Paper, curve: Curve, color: ColorId, from: number, to: number): void {
  const middle = ctx.canvas.width / 2;
  const line = (a: number, b: number, ink: string, width: number, aside: number) => {
    const count = Math.max(1, Math.ceil(Math.abs(b - a) / FINE));
    ctx.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const { x, y } = penAt(curve, a + ((b - a) * i) / count);
      ctx.lineTo(middle + x * radius + aside, middle + y * radius + aside);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const width = Math.max(2, radius * 0.021);
  const { base, light, deep } = INKS[color];
  ctx.lineCap = ctx.lineJoin = 'round';
  line(from, to, color === 'white' ? deep : base, width, 0);
  // The round end of the thick line covers the last bit of light, so that is drawn once more.
  line(from - Math.sign(to - from) * Math.min(0.12, Math.abs(from)), to, light, width * 0.3, -width * 0.16);
}

export function drawAll(paper: Paper, curves: readonly Curve[]): void {
  const { canvas } = paper.ctx;
  paper.ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const curve of curves) for (const { color, from, to } of curve.strokes) drawPiece(paper, curve, color, from, to);
}

/** Moves the wheel to an angle and draws what is new. The way back stays on the same line. */
export function roll(paper: Paper, curve: Curve, color: ColorId, before: number, angle: number): void {
  const last = curve.strokes.at(-1);
  let stroke: Stroke;
  if (last?.color === color && before >= last.from && before <= last.to) stroke = last;
  else curve.strokes.push((stroke = { color, from: before, to: before }));
  if (angle > stroke.to) {
    drawPiece(paper, curve, color, stroke.to, angle);
    stroke.to = angle;
  } else if (angle < stroke.from) {
    drawPiece(paper, curve, color, stroke.from, angle);
    stroke.from = angle;
  }
}
