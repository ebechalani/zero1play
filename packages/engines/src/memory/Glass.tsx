import type { CSSProperties } from 'react';
import { draw, Drawing, ellipse, RAMPS } from '@zero1/art';
import type { Point } from './board.ts';

/** The lens is this share of the drawing, and its middle is in the middle of its upper left part. */
const LENS = 0.66;
/** Before it sets off it is this much bigger, so that everybody notices it. */
const EAGER = 1.2;

/** A magnifying glass: a Zero that is carried by a One. */
const GLASS = draw(
  'memory-glass',
  (a) => {
    a.pill(336, 306, 74, 210, 'yellow', { rotate: -45 });
    a.pill(318, 296, 50, 62, 'metal', { rotate: -45, gloss: false });
    a.flat(ellipse(169, 169, 145, 145), '#FFFFFF', 0.16);
    a.line('M76 146a97 97 0 0 1 64 -68', '#FFFFFF', 18, 0.75);
    a.ring(169, 169, 169, 169, 33, { ...RAMPS.blue, light: RAMPS.turquoise.light });
  },
  512,
  512,
);

interface GlassProps {
  /** The middle of the lens, in pixels from the middle of the board. */
  place: Point;
  /** Width of the lens above a card. */
  lens: number;
  isWaiting: boolean;
  isGone: boolean;
}

/** Glides over the open cards at the start: this is the moment to look. */
export function Glass({ place, lens, isWaiting, isGone }: GlassProps) {
  const style = {
    '--lens': `${lens}px`,
    '--whole': `${lens / LENS}px`,
    '--z1-detail': EAGER,
    transform: `translate(${place.x}px, ${place.y}px) scale(${isWaiting ? EAGER : 1})`,
  } as CSSProperties;
  return (
    <span className="mem-glass" data-gone={isGone || undefined} style={style} aria-hidden>
      <Drawing svg={GLASS} />
    </span>
  );
}
