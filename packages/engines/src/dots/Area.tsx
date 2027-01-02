import type { Spot } from './useStrokes.ts';

/** Somewhere in this light lies the right dot, but never in its middle. */
export function Area({ dot, turn, size }: { dot: Spot; turn: number; size: number }) {
  const [x, y] = [dot.x + Math.cos(turn * 2.4) * size * 0.2, dot.y + Math.sin(turn * 2.4) * size * 0.2];
  return <i className="dt-area" style={{ left: x, top: y, width: size, height: size }} />;
}
