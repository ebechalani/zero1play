import type { CSSProperties, Ref } from 'react';
import { Drawing } from '@zero1/art';
import { isKing, sideOf, type Size } from './board.ts';
import { CROWNS, DISCS, TOWERS } from './drawings.ts';
import type { Point } from './useCarry.ts';

export interface TokenProps {
  ref?: Ref<HTMLSpanElement>;
  /** Who it is, as in the cells of a position. */
  letter: string;
  style?: CSSProperties;
  /** `movable` and `taker` glow: they can move, or take. `doomed`: it is about to be taken. */
  look?: 'chosen' | 'doomed' | 'taker' | 'movable';
  invites?: boolean;
  dances?: boolean;
  returns?: boolean;
  /** Only its flight is seen. */
  isGone?: boolean;
  /** Milliseconds until the crown drops onto it. */
  crownedAfter?: number;
}

/** A man or a king. The crown is a picture of its own, because it drops onto the piece. */
export function Figure({ letter, ...rest }: { letter: string; 'data-new'?: boolean }) {
  const side = sideOf(letter);
  if (!isKing(letter)) return <Drawing svg={DISCS[side]} />;
  return (
    <>
      <Drawing svg={TOWERS[side]} />
      <Drawing svg={CROWNS[side]} className="dr-crown" {...rest} />
    </>
  );
}

/** A piece on its square, with a crown when it is a king. */
export const Token = ({ ref, letter, style, look, invites, dances, returns, isGone, crownedAfter }: TokenProps) => (
  <span
    ref={ref}
    className={isGone ? 'dr-token dr-gone' : 'dr-token'}
    style={{ ...style, ...(crownedAfter === undefined ? {} : { '--wait': `${crownedAfter}ms` }) } as CSSProperties}
    data-look={look}
    data-invites={invites || undefined}
    data-dances={dances || undefined}
    data-returns={returns || undefined}
  >
    <span className="dr-body">
      <Figure letter={letter} data-new={crownedAfter !== undefined || undefined} />
    </span>
  </span>
);

/** The way of a piece, one arrow for each hop. */
export function Arrows({ path, size, seenAt }: { path: readonly number[]; size: Size; seenAt(at: number): Point }) {
  return (
    <svg className="dr-arrows" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {path.slice(1).map((to, i) => {
        const [one, two] = [seenAt(path[i]!), seenAt(to)];
        const [dx, dy] = [two.x - one.x, two.y - one.y];
        const long = Math.hypot(dx, dy);
        const [ux, uy] = [dx / long, dy / long];
        const at = (ahead: number, aside = 0) => `${one.x + 0.5 + ux * ahead - uy * aside} ${one.y + 0.5 + uy * ahead + ux * aside}`;
        const [start, end] = [i === 0 ? 0.35 : 0.3, long - 0.1];
        const d = `M${at(start, 0.09)}L${at(end - 0.36, 0.09)}L${at(end - 0.36, 0.25)}L${at(end)}L${at(end - 0.36, -0.25)}L${at(end - 0.36, -0.09)}L${at(start, -0.09)}Z`;
        return (
          <g key={i} style={{ '--order': i } as CSSProperties}>
            <path d={d} fill="#E8780F" stroke="#E8780F" strokeWidth=".15" strokeLinejoin="round" />
            <path d={d} fill="#FFE58F" stroke="#FFE58F" strokeWidth=".03" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}
