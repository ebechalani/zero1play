import type { CSSProperties, ReactNode } from 'react';
import { FitText, usePress, type PieceState } from '@zero1/engine-sdk';
import { seasonOf } from './dates.ts';
import { FINE, type RingPlan } from './ring.ts';
import { RingPicture } from './RingPicture.tsx';
import type { RingId } from './rounds.ts';

interface PieceProps {
  ring: RingId;
  item: number;
  name: string;
  /** Only the place in the ring can be seen. */
  isHidden?: boolean;
  state?: PieceState;
  /** Number of the step that ends here. */
  step?: string;
}

/** A round picture with its name: a day, a month or a season. */
export function RingPiece({ ring, item, name, isHidden, state = 'idle', step }: PieceProps) {
  return (
    <span className="cal-piece" data-state={state} data-hidden={isHidden || undefined}>
      {isHidden ? <span className="cal-piece-back" /> : <RingPicture ring={ring} item={item} />}
      {!isHidden && <FitText className="cal-piece-name">{name}</FitText>}
      {step && <span className="cal-step">{step}</span>}
    </span>
  );
}

/** A piece that lies in the ring and answers a touch. */
export function RingButton({ label, onPress, children }: { label: string; onPress(button: HTMLElement): void; children: ReactNode }) {
  const press = usePress<HTMLButtonElement>(onPress);
  return <button type="button" className="cal-ring-button" aria-label={label} {...press}>{children}</button>;
}

const TRACKS = { week: ['#8E7BEF', '#5B45C9'], season: [['#6FA0FF', '#1E3F9E'], ['#8ED964', '#23865A'], ['#FFD04A', '#D97A10'], ['#FF9D55', '#B5460F']] } as const;
const colorsOf = (ring: RingId, item: number) => (ring === 'week' ? TRACKS.week : TRACKS.season[ring === 'months' ? seasonOf(item) : item]);

interface BoardProps {
  ring: RingId;
  /** The items from the top around to the right. */
  order: readonly number[];
  plan: RingPlan;
  size: { width: number; height: number };
  hub: ReactNode;
  /** The red ring lies on this place. */
  marker?: { place: number; hops: number };
  children(item: number, place: number): ReactNode;
}

/** The ring runs like a clock in every language. Its track has the colours of the seasons. */
export function RingBoard({ ring, order, plan: { piece, places, line }, size, hub, marker, children }: BoardProps) {
  const parts = order.map((item, place) => {
    const points = Array.from({ length: FINE + 3 }, (_, i) => line[(place * FINE - FINE / 2 + i - 1 + line.length) % line.length]);
    return { item, path: `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`, colors: colorsOf(ring, item) };
  });
  const lip = piece.height * 0.07;
  return (
    <div className="cal-round" dir="ltr" style={{ width: size.width, height: size.height, '--piece-w': `${piece.width}px`, '--piece-h': `${piece.height}px` } as CSSProperties}>
      <svg className="cal-track" viewBox={`0 0 ${size.width} ${size.height}`} aria-hidden fill="none">
        <g transform={`translate(0 ${lip * 1.6})`}>{parts.map(({ item, path }) => <path key={item} d={path} stroke="#1E2A5A" strokeWidth={piece.height * 0.52} opacity=".16" />)}</g>
        <g transform={`translate(0 ${lip})`}>{parts.map(({ item, path, colors }) => <path key={item} d={path} stroke={colors[1]} strokeWidth={piece.height * 0.5} />)}</g>
        {parts.map(({ item, path, colors }) => <path key={item} d={path} stroke={colors[0]} strokeWidth={piece.height * 0.5} />)}
        <path d={`M${line.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`} stroke="#FFF" strokeWidth={piece.height * 0.06} strokeDasharray={`0 ${piece.height * 0.16}`} strokeLinecap="round" opacity=".75" />
      </svg>
      <div className="cal-hub">{hub}</div>
      {order.map((item, place) => (
        <div key={item} className="cal-place" style={{ left: places[place].x, top: places[place].y }}>{children(item, place)}</div>
      ))}
      {marker && (
        <span className="cal-marker" style={{ transform: `translate(${places[marker.place].x}px, ${places[marker.place].y}px)` }} aria-hidden>
          <svg key={marker.hops} viewBox="0 0 60 60" data-hop={marker.hops > 0 || undefined}><RingMark /></svg>
        </span>
      )}
    </div>
  );
}

/** The thick red ring of the wall calendar. */
const RingMark = () => <g fill="none"><circle cx="30" cy="31.5" r="26.5" stroke="#7E1F4A" strokeWidth="5" opacity=".5" /><circle cx="30" cy="30" r="26.5" stroke="#F4525C" strokeWidth="5" /><path d="M9 21A23.5 23.5 0 0 1 20 8.8" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" opacity=".85" /></g>;
