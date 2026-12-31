import { memo, useId, type CSSProperties } from 'react';
import { formOf } from './forms.ts';
import { polygonOf, type Point, type Pose } from './geometry.ts';
import type { Plan } from './layout.ts';
import { placed, type Place, type Puzzle } from './puzzle.ts';
import { linesIn } from './solve.ts';

const boxStyle = ({ left, top, width, height }: Plan['board']) => ({ left, top, width, height });

/** The toy board: a field for the figure and a tray for the pieces. It stays as it is while pieces move. */
export const Board = memo(function Board({ plan, puzzle, label }: { plan: Plan; puzzle: Puzzle; label: string }) {
  return (
    <>
      <div className="tg-base" />
      <div className="tg-field" style={boxStyle(plan.board)} role="img" aria-label={label} />
      <div className="tg-field tg-tray" style={boxStyle(plan.tray)} />
      {puzzle.isFree && <Silhouette plan={plan} puzzle={puzzle} />}
    </>
  );
});

/** One hollow in the shape of the whole figure, with the outlines of the pieces that help. */
function Silhouette({ plan: { origin, unit }, puzzle }: { plan: Plan; puzzle: Puzzle }) {
  const id = useId();
  const figure = puzzle.places.map((place) => polygonOf(placed(place.piece, place)));
  const paths = figure.map((polygon) => `M${polygon.map(({ x, y }) => `${x} ${y}`).join('L')}Z`);
  const whole = paths.join('');
  return (
    <svg className="tg-figure" aria-hidden="true">
      <g transform={`translate(${origin.x} ${origin.y}) scale(${unit})`}>
        <clipPath id={id}>
          {paths.map((path, i) => (
            <path key={i} d={path} />
          ))}
        </clipPath>
        <path d={whole} className="tg-lip" transform="translate(0.02 0.03)" />
        <path d={whole} className="tg-dark" />
        <g clipPath={`url(#${id})`}>
          <path d={whole} className="tg-floor" transform="translate(0.08 0.11)" />
          <path d={linesIn(figure, puzzle.lines).map(([a, b]) => `M${a.x} ${a.y}L${b.x} ${b.y}`).join('')} className="tg-line" />
        </g>
      </g>
    </svg>
  );
}

interface SpotProps {
  place: Pick<Place, 'piece' | 'paint'> & Pose;
  /** The middle of it on the stage, in pixels. */
  at: Point;
  unit: number;
  layer: number;
}

const spotStyle = ({ place, at, unit, layer }: SpotProps): CSSProperties => {
  const { left, top } = formOf(place.piece, place).box;
  return { left: at.x + left * unit, top: at.y + top * unit, zIndex: layer };
};
const spotBox = ({ place, unit }: SpotProps) => {
  const { left, top, width, height } = formOf(place.piece, place).box;
  return { width: width * unit, height: height * unit, viewBox: `${left} ${top} ${width} ${height}` };
};

/** The hollow for one piece. */
export function Hollow({ coloured, ...spot }: SpotProps & { coloured: boolean }) {
  const id = useId();
  const { path } = formOf(spot.place.piece, spot.place);
  return (
    <svg className="tg-spot tg-hollow z1-paint" data-paint={coloured ? spot.place.paint : undefined} data-coloured={coloured || undefined} style={spotStyle(spot)} {...spotBox(spot)} aria-hidden="true">
      <clipPath id={id}>
        <path d={path} />
      </clipPath>
      <path d={path} className="tg-lip" />
      <path d={path} className="tg-dark" />
      <g clipPath={`url(#${id})`}>
        <path d={path} className="tg-floor" transform="translate(0.09 0.12)" />
      </g>
    </svg>
  );
}

/** A glowing outline: here a piece belongs, or here it would come to lie now. */
export function Glow({ kind, ...spot }: SpotProps & { kind: 'hint' | 'here' }) {
  const { path } = formOf(spot.place.piece, spot.place);
  return (
    <svg className="tg-spot tg-glow" data-kind={kind} style={spotStyle(spot)} {...spotBox(spot)} aria-hidden="true">
      <path d={path} className="tg-halo" />
      <path d={path} className="tg-outline" />
    </svg>
  );
}
