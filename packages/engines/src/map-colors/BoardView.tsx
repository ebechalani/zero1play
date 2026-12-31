import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { isKeyClick } from '@zero1/engine-sdk';
import type { Board, View } from './board.ts';
import { distance, isInside, toLine, type Point } from './geometry.ts';
import { Evening, pathOf, Sea, Water } from './Grounds.tsx';
import { neighbourTowards, type Room } from './layout.ts';
import type { PaintName } from './paints.ts';
import { Lamp, Region, Sign } from './Places.tsx';

/** A finger that comes down beside everything still means what is so near. Pixels. */
const NEAR = 26;

/** The place at a point, or the one that is only just beside it. */
export function placeAt(view: View, point: Point): number | null {
  let [best, least] = [-1, NEAR];
  for (const [i, { at, room, outline }] of view.places.entries()) {
    const far = outline.length === 0 ? distance(at, point) - room : isInside(point, outline) ? 0 : toLine(point, outline, true);
    if (far < least) [best, least] = [i, Math.max(0, far)];
    if (far <= 0) return i;
  }
  return best < 0 ? null : best;
}

const ARROWS: Record<string, Point> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The line between two that have the same colour. It shivers, and its beads can be seen without any motion. */
const Twins = ({ pair, line, wide }: { pair: [number, number]; line: string; wide: number }) => (
  <g className="mc-shiver" data-twins={pair.join(' ')} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={line} stroke="#7d1743" strokeWidth={wide * 3} />
    <path d={line} stroke="#fff" strokeWidth={wide * 2} />
    <path d={line} stroke="#e0455a" strokeWidth={wide * 1.5} strokeDasharray={`0 ${wide * 2.4}`} />
  </g>
);

interface BoardViewProps {
  ref: Ref<SVGSVGElement>;
  board: Board;
  view: View;
  room: Room;
  size: { width: number; height: number };
  label: string;
  paints: readonly number[];
  /** Where the finger touched last. Paint spreads from there. */
  touch: { place: number; at: Point } | null;
  hops: readonly number[];
  ripple: { at: Point; count: number } | null;
  /** Pairs with the same colour. */
  trouble: [number, number][];
  /** The place that a hint shows, or that invites to begin. */
  glow: number | null;
  isDone: boolean;
  nameOf(place: number): string;
  onPaint(place: number, at: Point): void;
  /** A touch beside all places. */
  onMiss(at: Point): void;
}

export function BoardView({ ref, board, view, room, size, label, paints, touch, hops, ripple, trouble, glow, isDone, nameOf, onPaint, onMiss }: BoardViewProps) {
  const [focused, setFocused] = useState<number | null>(null);
  const touchedAt = useRef(-Infinity);
  const places = useRef<(SVGGElement | null)[]>([]);
  const isMap = board.form === 'map';
  const colour = (place: number): PaintName | null => (paints[place] ? board.paints[paints[place] - 1]! : null);
  const borders = useMemo(() => view.links.map(({ line }) => pathOf(line)).join(''), [view]);
  const isTwin = (a: number, b: number) => trouble.some(([one, other]) => one === a && other === b);
  const wide = Math.max(4, 9 * view.scale);

  const onDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const { left, top } = event.currentTarget.getBoundingClientRect();
    const point: Point = [event.clientX - left, event.clientY - top];
    const place = placeAt(view, point);
    if (place === null) return onMiss(point);
    touchedAt.current = event.timeStamp;
    onPaint(place, point);
  };
  const onKey = (event: KeyboardEvent, place: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) onPaint(place, view.places[place]!.at);
    }
    const way = ARROWS[event.key];
    if (!way) return;
    event.preventDefault();
    places.current[neighbourTowards(view.places, place, way)]?.focus();
  };
  const outline = (place: number) => {
    const { at: [x, y], room: r, outline: line } = view.places[place]!;
    return isMap ? pathOf(line, true) : `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  };

  return (
    <svg ref={ref} className="mc-board" {...size} role="group" aria-label={label} data-form={board.form} data-done={isDone || undefined} onPointerDown={onDown}>
      {isMap ? <Sea panel={room.panel} view={view} seed={board.seed} /> : <Evening panel={room.panel} view={view} seed={board.seed} />}
      {ripple && (
        <g key={ripple.count} transform={`translate(${ripple.at.join(' ')})`} fill="none" stroke="#fff" strokeWidth="5">
          <circle r="30" className="mc-ripple" />
          <circle r="17" className="mc-ripple" />
        </g>
      )}
      {!isMap &&
        view.links.map(({ a, b, line }) => {
          const isLit = paints[a]! > 0 && paints[b]! > 0 && paints[a] !== paints[b];
          const thick = Math.max(5, 11 * view.scale);
          const rope = pathOf(line);
          return (
            <g key={`${a} ${b}`} fill="none" strokeLinecap="round">
              <path d={rope} stroke="#10183f" strokeWidth={thick} opacity="0.4" transform="translate(2 5)" />
              <path d={rope} stroke="#8e5a34" strokeWidth={thick * 1.25} />
              <path d={rope} stroke="#e2ab6b" strokeWidth={thick * 0.75} strokeDasharray={`${thick * 0.9} ${thick * 0.75}`} />
              <path d={rope} stroke="#ffe694" strokeWidth={thick * 0.95} className="mc-current" data-lit={isLit || undefined} />
              {isTwin(a, b) && <Twins pair={[a, b]} line={rope} wide={thick * 0.8} />}
            </g>
          );
        })}
      {view.places.map((place, i) => (
        <g
          key={i}
          ref={(element) => {
            places.current[i] = element;
          }}
          role="button"
          tabIndex={0}
          className="mc-place"
          data-place={i}
          data-colour={paints[i]}
          aria-label={nameOf(i)}
          onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible') ? i : null)}
          onBlur={() => setFocused(null)}
          onKeyDown={(event) => onKey(event, i)}
          // Screen readers click without a finger.
          onClick={(event) => (isKeyClick(event) || event.timeStamp - touchedAt.current > 1000) && onPaint(i, place.at)}
        >
          {isMap ? <Region place={place} paint={colour(i)} from={touch?.place === i ? touch.at : place.at} /> : <Lamp place={place} paint={colour(i)} />}
        </g>
      ))}
      <g className="mc-above">
        {isMap && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={borders} stroke="#cf9f63" strokeWidth={wide * 1.25} />
            <path d={borders} stroke="#fff4dc" strokeWidth={wide * 0.72} />
          </g>
        )}
        {isMap && <Water view={view} />}
        {isMap && trouble.map(([a, b]) => {
          const line = view.links.filter((link) => link.a === a && link.b === b).map((link) => pathOf(link.line)).join('');
          return <Twins key={`${a} ${b}`} pair={[a, b]} line={line} wide={wide} />;
        })}
        {glow !== null && (
          <g className="mc-glow" data-glow={glow} fill="none" strokeLinejoin="round">
            <path d={outline(glow)} stroke="#f08c1a" strokeWidth={wide * 2.4 + 3} opacity="0.55" />
            <path d={outline(glow)} stroke="#ffe25e" strokeWidth={wide * 2.4} />
            <path d={outline(glow)} stroke="#fff" strokeWidth={wide * 0.8} />
          </g>
        )}
        {view.places.map((place, i) => {
          const paint = colour(i);
          return paint && <Sign key={i} hops={hops[i]!} place={place} paint={paint} isShy={trouble.some((pair) => pair.includes(i))} delay={i * 60} />;
        })}
        {focused !== null && (
          <g fill="none" strokeLinejoin="round">
            <path d={outline(focused)} stroke="var(--focus-inside)" strokeWidth={wide * 1.6 + 5} />
            <path d={outline(focused)} stroke="var(--focus)" strokeWidth={wide * 1.2} />
          </g>
        )}
      </g>
    </svg>
  );
}
