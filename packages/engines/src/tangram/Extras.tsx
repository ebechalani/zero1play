import type { CSSProperties, PointerEvent } from 'react';
import { Icon } from '@zero1/art';
import { isKeyClick, usePress } from '@zero1/engine-sdk';
import { formOf } from './forms.ts';
import type { Point } from './geometry.ts';
import type { Plan } from './layout.ts';
import type { Part, Place } from './puzzle.ts';
import { Toy } from './Toy.tsx';

interface RingProps {
  at: Point;
  /** Pixels from the middle to the arrows. */
  radius: number;
  /** Nobody has turned anything yet, so it shows how. */
  isCalling: boolean;
  /** Only the slanted piece has another side. */
  flip: { label: string; onFlip(): void } | null;
  /** Where the button to flip it stands when there is room: in the tray no other piece lies on its left. */
  side: 'left' | 'right';
  /** The size of the stage. */
  width: number;
  height: number;
}

/**
 * The ground inside the ring, below all pieces. Whoever taps on an arrow, or beside a piece that has just swung away, turns it as well.
 * The piece may swing in below the mouse before its button is let go, and then there is no click. So it is the letting go that counts.
 */
export function TurnTable({ at, radius, label, onTurn }: Pick<RingProps, 'at' | 'radius'> & { label: string; onTurn(): void }) {
  const isInside = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLButtonElement>) => {
    const { left, top, width } = currentTarget.getBoundingClientRect();
    return Math.hypot(clientX - left - width / 2, clientY - top - width / 2) <= width / 2;
  };
  return (
    <button
      type="button"
      tabIndex={-1}
      className="tg-turntable"
      aria-label={label}
      style={{ left: at.x - radius, top: at.y - radius, width: radius * 2, height: radius * 2 }}
      onPointerDown={(event) => event.button === 0 && event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerUp={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && isInside(event) && onTurn()}
      onClick={(event) => isKeyClick(event) && onTurn()}
    />
  );
}

/** Two arrows around the chosen piece: one more tap turns it. */
export function Ring({ at, radius, isCalling, flip, side, width, height }: RingProps) {
  const press = usePress(() => flip?.onFlip());
  const size = Math.min(84, Math.max(48, Math.min(width, height) * 0.11));
  // The button stands beside the ring, in the gap between its arrows, and never leaves the stage.
  const away = radius + size * 0.42;
  const [before, after] = [at.x - away - size / 2, at.x + away - size / 2];
  const left = Math.max(4, side === 'right' && after + size < width ? after : before);
  const top = Math.min(height - size - 4, Math.max(4, at.y - size / 2));
  return (
    <>
      <svg className="tg-ring" data-calling={isCalling || undefined} width={radius * 2} height={radius * 2} viewBox="-50 -50 100 100" style={{ left: at.x - radius, top: at.y - radius }} aria-hidden="true">
        <g>
          {[0, 180].map((turn) => (
            <g key={turn} transform={`rotate(${turn})`}>
              <path className="tg-ring-case" d="M-44 -8A45 45 0 0 1 24 -38M24 -46L37 -30L17 -27Z" />
              <path className="tg-ring-line" d="M-44 -8A45 45 0 0 1 24 -38" />
              <path className="tg-ring-head" d="M24 -46L37 -30L17 -27Z" />
            </g>
          ))}
        </g>
      </svg>
      {flip && (
        <button type="button" tabIndex={-1} className="tg-flip" aria-label={flip.label} style={{ width: size, height: size, left, top }} {...press}>
          <FlipSign />
        </button>
      )}
    </>
  );
}

/** A piece and its picture in a mirror. */
const FlipSign = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M19 9V39H4Z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
    <path d="M29 9V39H44Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
  </svg>
);

/** Shows the youngest what to do: a piece glides to its place, again and again, until somebody touches the board. */
export function Invitation({ part, place, plan, from }: { part: Part; place: Place; plan: Plan; from: Point }) {
  const { origin, unit, shrink } = plan;
  const { left, top } = formOf(part.piece, part.start).box;
  const style = {
    marginLeft: left * unit,
    marginTop: top * unit,
    '--middle': `${-left * unit}px ${-top * unit}px`,
    '--from': `translate(${from.x}px, ${from.y}px) scale(${shrink})`,
    '--to': `translate(${origin.x + place.x * unit}px, ${origin.y + place.y * unit}px)`,
  } as CSSProperties;
  return (
    <span className="tg-invitation" style={style}>
      <Toy form={formOf(part.piece, part.start)} paint={part.paint} unit={unit} />
      <span className="tg-hand" style={{ left: -left * unit, top: -top * unit }}>
        <Icon name="tap" />
      </span>
    </span>
  );
}
