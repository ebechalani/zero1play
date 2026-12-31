// The station: two trains share the same rails. The one to remember comes and goes, and ours is built in its place.
import type { ReactNode } from 'react';
import type { Room } from './plan.ts';

/** - `in`: rolls in and stands there  - `out`: rolls away  - `away`: is not here */
export type Move = 'in' | 'out' | 'away';

interface TrainProps {
  layer: 'model' | 'ours';
  label: string;
  rows: Room['rows'];
  move: Move;
  engine: ReactNode;
  /** Whether a wagon stands at a place, so that the hook between two of them closes. */
  isThere(place: number): boolean;
  /** A small number on the rails below each place. */
  numberOf?(place: number): string;
  children(place: number): ReactNode;
}

export function Train({ layer, label, rows, move, engine, isThere, numberOf, children }: TrainProps) {
  return (
    <div className="train-layer" data-layer={layer} data-move={move} role="group" aria-label={label} aria-hidden={move !== 'in' || undefined} inert={move !== 'in'}>
      {rows.map((places, row) => (
        <div key={row} className="train-row">
          <div className="train-roll">
            {row === 0 && (
              <span className="train-cell" data-hooked={isThere(0) || undefined}>
                {engine}
              </span>
            )}
            {places.map((place, at) => (
              <span key={place} className="train-cell" data-hooked={(at < places.length - 1 && isThere(place) && isThere(place + 1)) || undefined}>
                {children(place)}
                {numberOf && <b className="train-number">{numberOf(place)}</b>}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Station({ rows, isRolling, children }: { rows: number; isRolling: boolean; children: ReactNode }) {
  return (
    <div className="train-station" data-rolling={isRolling || undefined}>
      <Land />
      <div className="train-rails" aria-hidden>
        {Array.from({ length: rows }, (_, row) => (
          <span key={row} className="train-row">
            <i />
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}

/** Hills, trees and clouds behind the rails: Zeros on Ones, as everywhere. */
const Land = () => (
  <svg className="train-land" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="train-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9FDCFF" />
        <stop offset="1" stopColor="#EAF8FF" />
      </linearGradient>
      <linearGradient id="train-far" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#C9EFC4" />
        <stop offset="1" stopColor="#A2DDAF" />
      </linearGradient>
      <linearGradient id="train-near" x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor="#B7E77B" />
        <stop offset="1" stopColor="#7FCB6A" />
      </linearGradient>
      <radialGradient id="train-crown" cx="0.32" cy="0.24" r="0.95">
        <stop offset="0" stopColor="#A9E08B" />
        <stop offset="0.5" stopColor="#5CC45A" />
        <stop offset="1" stopColor="#2E9E5B" />
      </radialGradient>
    </defs>
    <rect width="1200" height="420" fill="url(#train-sky)" />
    <circle cx="1040" cy="72" r="58" fill="#FFF4D1" opacity="0.7" />
    <circle cx="1040" cy="72" r="38" fill="#FFE08A" />
    {[
      [230, 84, 1],
      [640, 54, 0.8],
      [890, 130, 0.62],
    ].map(([x, y, size]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`} fill="#FFFFFF" opacity="0.92">
        <ellipse cx="0" cy="10" rx="74" ry="20" />
        <circle cx="-26" cy="-4" r="25" />
        <circle cx="14" cy="-14" r="33" />
      </g>
    ))}
    <ellipse cx="240" cy="420" rx="420" ry="200" fill="url(#train-far)" />
    <ellipse cx="930" cy="430" rx="470" ry="240" fill="url(#train-far)" />
    {[
      [70, 262, 1],
      [150, 246, 0.72],
      [1010, 226, 0.8],
      [1130, 250, 1.05],
      [560, 292, 0.6],
    ].map(([x, y, size]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        <rect x="-7" y="20" width="14" height="70" rx="7" fill="#C98A4B" />
        <circle r="42" fill="url(#train-crown)" />
        <ellipse cx="-15" cy="-19" rx="10" ry="5" transform="rotate(-30 -15 -19)" fill="#FFFFFF" opacity="0.5" />
      </g>
    ))}
    <ellipse cx="600" cy="470" rx="980" ry="180" fill="url(#train-near)" />
  </svg>
);
