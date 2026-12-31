import type { CSSProperties } from 'react';
import { polygon } from '@zero1/art';
import type { Resource } from '@zero1/core';
import { usePress } from '@zero1/engine-sdk';
import { TIP } from './hex.ts';
import { Loot } from './Loot.tsx';
import { FOOT } from './drawings.ts';

/** Inside of a drawing whose shorter side is 100. */
function hexagon(turned: boolean, size: number, dx = 0, dy = 0): string {
  const [cx, cy] = turned ? [50 * TIP, 50] : [50, 50 * TIP];
  const corners = Array.from({ length: 6 }, (_, i): [number, number] => {
    const angle = ((i * 60 + (turned ? 0 : 30)) * Math.PI) / 180;
    return [cx + dx + Math.cos(angle) * size * TIP, cy + dy + Math.sin(angle) * size * TIP];
  });
  return polygon(corners, 0.34);
}
const boxOf = (turned: boolean) => (turned ? `0 0 ${100 * TIP} 100` : `0 0 100 ${100 * TIP}`);

/** The upper and the lower side of all stones. Every stone points here, so a big beach stays quick. */
export function StoneShapes({ turned }: { turned: boolean }) {
  const [cx, cy] = turned ? [50 * TIP, 50] : [50, 50 * TIP];
  return (
    <svg className="trs-shapes" aria-hidden="true">
      <defs>
        <radialGradient id="trs-top" cx=".32" cy=".22" r=".95">
          <stop offset="0" stopColor="#FDFBFF" />
          <stop offset=".4" stopColor="#D9D0EA" />
          <stop offset=".8" stopColor="#C9BEE0" />
          <stop offset="1" stopColor="#A998CB" />
        </radialGradient>
        <symbol id="trs-closed" viewBox={boxOf(turned)}>
          <path d={hexagon(turned, 44.5, 0, 4.5)} fill="#7C6AA6" />
          <path d={hexagon(turned, 44.5, 0, 1.5)} fill="#A998CB" />
          <path d={hexagon(turned, 44.5, 0, -2)} fill="url(#trs-top)" />
          <path d={hexagon(turned, 33, 1.6, -0.4)} fill="#9484BC" opacity=".2" />
          <path d={hexagon(turned, 33, 0, -2)} fill="#F1ECFA" opacity=".55" />
          <ellipse cx={cx - 20} cy={cy - 29} rx="10" ry="4.6" fill="#FFF" opacity=".9" transform={`rotate(-28 ${cx - 20} ${cy - 29})`} />
        </symbol>
        <symbol id="trs-open" viewBox={boxOf(turned)}>
          <path d={hexagon(turned, 45, 0, 2)} fill="#FFF" opacity=".75" />
          <path d={hexagon(turned, 45)} fill="var(--warm)" />
          <path d={hexagon(turned, 45)} fill="#1E2A5A" opacity=".2" />
          <path d={hexagon(turned, 41.5, 1.6, 2.6)} fill="var(--warm)" />
          <path d={hexagon(turned, 31.5, 0.6, 1)} fill="#FFF" opacity=".9" />
        </symbol>
      </defs>
    </svg>
  );
}

/** Marks that wind and water have left, so that no two neighbours look the same. */
const MARKS = ['M-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z', 'M-11 5L9 -6', 'M-9 -5h.1M4 -8h.1M-1 7h.1M11 4h.1', ''];

const PRINTS: readonly (readonly [x: number, y: number][])[] = [
  [], [[0, 1]], [[-17, 6], [17, -6]], [[-26, 8], [0, -10], [26, 8]], [[-16, -21], [16, -21], [-16, 21], [16, 21]],
  [[-26, -20], [26, -20], [0, 1], [-26, 22], [26, 22]], [[-26, -20], [0, -20], [26, -20], [-26, 21], [0, 21], [26, 21]],
];

/** Footprints to count, like the dots on a die. */
function Prints({ steps }: { steps: number }) {
  const size = [0, 1.3, 0.96, 0.8, 0.64, 0.58, 0.58][steps];
  return (
    <svg className="trs-prints" viewBox="-50 -50 100 100" aria-hidden="true">
      {PRINTS[steps].map(([x, y], i) => (
        <path key={i} d={FOOT} transform={`translate(${x} ${y}) scale(${i % 2 === 0 ? size : -size} ${size})`} />
      ))}
    </svg>
  );
}

const GLIMMER = 'M0 -46C5 -14 14 -5 46 0C14 5 5 14 0 46C-5 14 -14 5 -46 0C-14 -5 -5 -14 0 -46Z';

export interface StoneProps {
  stone: number;
  turned: boolean;
  /** Null: nobody has looked below it. Zero: the treasure. */
  steps: number | null;
  /** The number in the digits of the reader. */
  written: string;
  hasPrints: boolean;
  colour: string;
  resource: Resource | undefined;
  /** `glimmer`: warmer than the last one. `best`: the light bulb says so. `invite`: begin here. */
  call?: 'glimmer' | 'best' | 'invite';
  isFaded: boolean;
  isFocus: boolean;
  label: string;
  style: CSSProperties;
  onPress(stone: number, button: HTMLElement): void;
}

export function Stone({ stone, turned, steps, written, hasPrints, colour, resource, call, isFaded, isFocus, label, style, onPress }: StoneProps) {
  const press = usePress<HTMLButtonElement>((button) => onPress(stone, button));
  const mark = MARKS[(stone * 7 + (stone >> 2)) % MARKS.length];
  const [cx, cy] = turned ? [50 * TIP, 50] : [50, 50 * TIP];
  const box = boxOf(turned);
  return (
    <button
      type="button"
      className="trs-stone"
      data-stone={stone}
      data-steps={steps ?? undefined}
      data-call={call}
      data-faded={isFaded || undefined}
      aria-label={label}
      tabIndex={isFocus ? 0 : -1}
      style={{ ...style, '--warm': colour } as CSSProperties}
      {...press}
    >
      {/* Only the stone itself can be touched: the corners of its box belong to its neighbours. */}
      <svg className="trs-hit" viewBox={box} aria-hidden="true"><path d={hexagon(turned, 50)} /></svg>
      {steps !== null && (
        <span className="trs-below" key={steps === 0 ? 'treasure' : 'open'}>
          <svg viewBox={box} aria-hidden="true"><use href="#trs-open" /></svg>
          {steps === 0 ? <span className="trs-prize"><Loot resource={resource} /></span> : hasPrints && steps < PRINTS.length ? <Prints steps={steps} /> : <b key={steps}>{written}</b>}
        </span>
      )}
      <span className="trs-above">
        <svg viewBox={box} aria-hidden="true">
          <use href="#trs-closed" />
          {mark && <path className="trs-mark" d={mark} transform={`translate(${cx} ${cy})`} />}
        </svg>
      </span>
      {call && (call === 'glimmer' ? <svg className="trs-glimmer" viewBox="-50 -50 100 100" aria-hidden="true"><path d={GLIMMER} /></svg> : <svg className="trs-call" viewBox={box} aria-hidden="true"><path d={hexagon(turned, 45)} /><path d={hexagon(turned, 45)} /></svg>)}
    </button>
  );
}
