// One vehicle on the asphalt. It can be pulled along its lane, tapped, or driven with the arrow keys.
import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from 'react';
import { Drawing } from '@zero1/art';
import type { Look } from './fleet.ts';
import type { Vehicle as VehicleType } from './jam.ts';
import { vehiclePicture } from './vehicles.ts';

/** Less than this is a tap of a trembling finger, in pixels. */
const TREMBLE = 7;
/** So far a vehicle can be pushed against what stands in its way, in places. */
const GIVE = 0.05;
/** So far the taxi may be pulled out of the open gate. */
const BEYOND = 0.7;

export interface VehicleProps {
  ref: Ref<HTMLButtonElement>;
  vehicle: VehicleType;
  look: Look;
  place: number;
  range: { from: number; to: number };
  /** The gate is open for it. */
  isFree: boolean;
  label: string;
  /** Milliseconds for a move. */
  pace: number;
  canPlay: boolean;
  marks: { help?: boolean; ready?: boolean; away?: boolean; cheer?: number; quiet?: boolean };
  onSelect(): void;
  onTap(): void;
  /** It was let go here, or driven here with a key. */
  onMove(to: number): void;
  /** It stands against something in this direction. */
  onStuck(direction: 1 | -1): void;
  /** A key for the other direction, which no vehicle can take. */
  onTurn(): void;
}

interface Pull {
  pointerId: number;
  from: number;
  offset: number;
  hasPulled: boolean;
  /** The side on which it has touched something. */
  touching: 0 | 1 | -1;
}

const KEYS: Record<string, { isAcross: boolean; direction: 1 | -1 }> = {
  ArrowLeft: { isAcross: true, direction: -1 }, ArrowRight: { isAcross: true, direction: 1 },
  ArrowUp: { isAcross: false, direction: -1 }, ArrowDown: { isAcross: false, direction: 1 },
};
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function Vehicle({ ref, vehicle, look, place, range, isFree, label, pace, canPlay, marks, onSelect, onTap, onMove, onStuck, onTurn }: VehicleProps) {
  const pull = useRef<Pull | null>(null);
  const { isAcross, length, lane } = vehicle;
  const spot = (event: PointerEvent) => (isAcross ? event.clientX : event.clientY);
  /** Pixels of one place on the screen, also when the page is zoomed. */
  const unitOf = (button: HTMLElement) => button.getBoundingClientRect()[isAcross ? 'width' : 'height'] / length;

  const show = (button: HTMLElement, offset: number | null) => {
    button.toggleAttribute('data-held', offset !== null);
    button.style.setProperty('--pull', String(offset ?? 0));
  };
  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary || pull.current || !canPlay) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pull.current = { pointerId: event.pointerId, from: spot(event), offset: 0, hasPulled: false, touching: 0 };
    onSelect();
  };
  const follow = (event: PointerEvent<HTMLButtonElement>) => {
    const held = pull.current;
    if (held?.pointerId !== event.pointerId) return null;
    const pixels = spot(event) - held.from;
    if (Math.abs(pixels) > TREMBLE) held.hasPulled = true;
    const [low, high] = [range.from - place - GIVE, range.to - place + (isFree ? BEYOND : GIVE)];
    const wish = pixels / unitOf(event.currentTarget);
    held.offset = clamp(wish, low, high);
    const touching = wish > high + 0.12 ? 1 : wish < low - 0.12 ? -1 : 0;
    if (touching !== 0 && touching !== held.touching) onStuck(touching);
    held.touching = touching;
    return held;
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const held = follow(event);
    if (held?.hasPulled) show(event.currentTarget, held.offset);
  };
  const up = (event: PointerEvent<HTMLButtonElement>) => {
    const held = event.type === 'pointercancel' ? pull.current : follow(event);
    if (held?.pointerId !== event.pointerId) return;
    pull.current = null;
    show(event.currentTarget, null);
    if (!canPlay || event.type === 'pointercancel') return;
    if (!held.hasPulled) return onTap();
    const to = clamp(Math.round(place + held.offset), range.from, range.to);
    if (to !== place) onMove(to);
  };
  const key = (event: KeyboardEvent<HTMLButtonElement>) => {
    const arrow = KEYS[event.key];
    if (!arrow) return;
    event.preventDefault();
    event.stopPropagation();
    if (!canPlay || pull.current) return;
    if (arrow.isAcross !== isAcross) return onTurn();
    const to = place + arrow.direction;
    if (to < range.from || to > range.to) onStuck(arrow.direction);
    else onMove(to);
  };

  const [col, row] = isAcross ? [place, lane] : [lane, place];
  return (
    <button
      ref={ref}
      type="button"
      className="tf-car"
      data-model={look.model}
      data-across={isAcross || undefined}
      data-help={marks.help || undefined}
      data-ready={marks.ready || undefined}
      data-away={marks.away || undefined}
      data-cheer={marks.cheer !== undefined || undefined}
      aria-label={label}
      aria-hidden={marks.away || undefined}
      style={{ '--col': col, '--row': row, '--long': isAcross ? length : 1, '--high': isAcross ? 1 : length, '--pace': `${pace}ms`, '--turn': marks.cheer } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(event) => event.preventDefault()}
      onFocus={onSelect}
      onKeyDown={key}
      // A pointer was heard already. This is a key or a screen reader.
      onClick={({ detail }) => detail === 0 && canPlay && onTap()}
    >
      <span className="tf-body">
        <Drawing svg={vehiclePicture(look.model, look.paint, look.heading)} />
        {look.model === 'taxi' && <span className="tf-lids" data-quiet={marks.quiet || undefined}><i /><i /></span>}
      </span>
    </button>
  );
}
