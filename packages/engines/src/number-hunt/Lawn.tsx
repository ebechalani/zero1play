import type { CSSProperties } from 'react';
import { createRng } from '@zero1/core';
import type { Plot } from './layout.ts';

interface LawnProps {
  plot: Plot;
  seed: number;
}

/** Grass with stripes, as after mowing. Something grows wherever four stones meet, and all of it flowers in the end. */
export function Lawn({ plot, seed }: LawnProps) {
  const { cols, rows, width, height, edge } = plot;
  const [across, down] = [cols * width + 2 * edge.side, rows * height + edge.top + edge.bottom];
  const rng = createRng(seed);
  const size = Math.min(width, height) * 0.3;
  const corners = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => {
    const [x, y] = [i % (cols + 1), Math.floor(i / (cols + 1))];
    // At the edge they move inwards, where there is still grass.
    const left = Math.min(across - size * 0.55, Math.max(size * 0.55, edge.side + x * width + rng.int(-6, 6) * (width / 100)));
    const top = Math.min(down - size * 0.5, Math.max(size * 0.6, edge.top + y * height + rng.int(-4, 4) * (height / 100)));
    return { left, top, isEarly: rng.next() < 0.14, isTuft: rng.next() < 0.55, turn: rng.int(-20, 20), later: rng.int(0, 9) };
  });
  return (
    <svg className="nh-lawn" viewBox={`0 0 ${across} ${down}`} aria-hidden="true">
      {Array.from({ length: Math.ceil(cols / 2) }, (_, i) => (
        <rect key={i} x={edge.side + (2 * i + 1) * width} width={width} height={down} fill="#FFF" opacity=".1" />
      ))}
      {corners.map(({ left, top, isEarly, isTuft, turn, later }, i) => (
        <g key={i} transform={`translate(${left} ${top})`}>
          {isTuft && !isEarly && <use href="#nh-tuft" x={-size / 2} y={-size / 2} width={size} height={size} />}
          <g className="nh-daisy" data-early={isEarly || undefined} style={{ '--later': later } as CSSProperties}>
            <use href="#nh-daisy" x={-size / 2} y={-size / 2} width={size} height={size} transform={`rotate(${turn})`} />
          </g>
        </g>
      ))}
    </svg>
  );
}
