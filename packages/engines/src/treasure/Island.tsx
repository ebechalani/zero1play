import { useMemo } from 'react';
import { blob } from '@zero1/art';
import { createRng } from '@zero1/core';
import { PAPER_EDGE } from './layout.ts';
import type { MapRound } from './plan.ts';

/** The island below the squares. Its coast looks different on every map, but all squares are dry. */
export function Island({ round: { cols, rows, seed, landmarks } }: { round: MapRound }) {
  const { coast, meadows, waves } = useMemo(() => {
    const rng = createRng(seed);
    /** Squares between the outermost ones and the sea. */
    const beach = () => 0.05 + rng.next() * 0.13;
    const coast: [number, number][] = [];
    // Once around the map: a point for every square, and one for every corner.
    for (let x = 0; x < cols; x++) coast.push([x + 0.5, -beach()]);
    coast.push([cols - 0.05, 0.05]);
    for (let y = 0; y < rows; y++) coast.push([cols + beach(), y + 0.5]);
    coast.push([cols - 0.05, rows - 0.05]);
    for (let x = cols - 1; x >= 0; x--) coast.push([x + 0.5, rows + beach()]);
    coast.push([0.05, rows - 0.05]);
    for (let y = rows - 1; y >= 0; y--) coast.push([-beach(), y + 0.5]);
    coast.push([0.05, 0.05]);
    const meadows = landmarks.map(({ at }) =>
      Array.from({ length: 9 }, (_, i): [number, number] => {
        const angle = (i / 9) * 2 * Math.PI;
        const far = 0.72 + rng.next() * 0.4;
        return [at.x + 0.5 + Math.cos(angle) * far * 1.15, at.y + 0.55 + Math.sin(angle) * far];
      }),
    );
    const waves = Array.from({ length: 5 }, () => [rng.next() * cols, rng.next() * rows] as const);
    return { coast: blob(coast, 1), meadows: meadows.map((points) => blob(points, 1)), waves };
  }, [cols, rows, seed, landmarks]);
  const edge = PAPER_EDGE;
  return (
    <svg className="trs-island" viewBox={`${-edge} ${-edge} ${cols + 2 * edge} ${rows + 2 * edge}`} aria-hidden="true">
      <defs>
        <clipPath id="trs-coast"><path d={coast} /></clipPath>
        <linearGradient id="trs-land" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF0C9" />
          <stop offset="1" stopColor="#F7D592" />
        </linearGradient>
      </defs>
      <path d={coast} fill="none" stroke="#FFF" strokeOpacity=".7" strokeWidth=".12" />
      <path d={coast} fill="#E2AE66" transform="translate(.02 .06)" />
      <path d={coast} fill="url(#trs-land)" />
      <g clipPath="url(#trs-coast)">
        {meadows.map((d, i) => <path key={i} d={d} fill="#A9D977" opacity=".75" />)}
        {waves.map(([x, y], i) => <path key={i} d={`M${x} ${y}q.12 -.12 .24 0t.24 0`} fill="none" stroke="#DDAE66" strokeWidth=".035" strokeLinecap="round" opacity=".6" />)}
      </g>
    </svg>
  );
}
