import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { usePress } from '@zero1/engine-sdk';
import type { Room } from './layout.ts';
import type { Kind } from './paints.ts';
import { Piece, Sign } from './Piece.tsx';
import './pots.css';

/** From here on a finger carries something and does not only tap. Pixels. */
const LIFT = 14;

const Puddle = ({ kind, sign }: { kind: Kind; sign: boolean }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="36" fill={`url(#gp-${kind.paint}-2)`} />
    <circle cx="50" cy="53" r="31" fill={`url(#gp-${kind.paint}-0)`} />
    <path d="M27 45Q31 31 45 27" className="gp-shine" />
    {sign && <Sign paint={kind.paint} x={51} y={54} size={1.05} />}
  </svg>
);

const Sponge = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <g transform="rotate(-12 50 50)">
      <rect x="17" y="33" width="66" height="44" rx="15" fill="#8593c4" />
      <rect x="17" y="27" width="66" height="44" rx="15" fill="url(#gp-foam)" />
      <path d="M24 40Q25 32 34 32" className="gp-shine" />
      {[[37, 46, 4.5], [52, 38, 3], [49, 58, 5], [66, 45, 5.5], [70, 60, 3], [32, 60, 3]].map(([x, y, r]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r! * 0.8} fill="#8593c4" opacity="0.55" />)}
    </g>
    {[[76, 24, 7], [87, 36, 4.5], [22, 82, 5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke="#b7c4e6" strokeWidth="2.5" />)}
    <defs>
      <linearGradient id="gp-foam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f3f6ff" />
        <stop offset="1" stopColor="#b7c4e6" />
      </linearGradient>
    </defs>
  </svg>
);

/** Leans into the pot that is chosen. */
const Brush = ({ paint }: { paint: string }) => (
  <svg className="gp-brush" viewBox="0 0 60 60" aria-hidden="true">
    <path d="M50 8L27 33" stroke="#c98a4b" strokeWidth="10" strokeLinecap="round" />
    <path d="M49 7L28 30" stroke="#ffe9c2" strokeWidth="4" strokeLinecap="round" />
    <path d="M31 28L21 39" stroke="#8593c4" strokeWidth="13" />
    <path d="M30 27L21 37" stroke="#e3eafb" strokeWidth="5" />
    <path d="M15 32L28 44C24 53 14 56 5 55C9 50 8 39 15 32Z" fill={`url(#gp-${paint}-0)`} />
  </svg>
);

interface PotsProps {
  room: Room;
  label: string;
  kinds: Kind[];
  signs: boolean;
  /** Number of a kind, or 0 for the sponge. */
  chosen: number;
  nameOf(kind: number): string;
  onChoose(kind: number): void;
  /** Something was carried from here to a place of the window. */
  onDrop(kind: number, clientX: number, clientY: number): void;
  locked: boolean;
  /** More buttons, behind the pots. */
  children?: ReactNode;
}

/** Pots of paint, or tiles of a mosaic, and the sponge. A tap chooses, and a pull carries straight to a square. */
export function Pots({ room, label, kinds, signs, chosen, nameOf, onChoose, onDrop, locked, children }: PotsProps) {
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const hold = useRef<{ id: number; x: number; y: number; isLifted: boolean } | null>(null);
  const [carried, setCarried] = useState<number | null>(null);
  const isMosaic = kinds.some(({ shape }) => shape !== 'square');
  // A menu opens while something is in the hand: it is put back.
  useEffect(() => {
    if (!locked) return;
    hold.current = null;
    setCarried(null);
  }, [locked]);

  const follow = ({ clientX, clientY }: PointerEvent) => {
    const { left, top } = box.current!.getBoundingClientRect();
    if (ghost.current) ghost.current.style.transform = `translate(${clientX - left}px, ${clientY - top}px)`;
  };
  const take = (event: PointerEvent, kind: number) => {
    if (locked || event.button !== 0 || hold.current) return;
    onChoose(kind);
    box.current!.setPointerCapture(event.pointerId);
    hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, isLifted: false };
  };
  const release = (event: PointerEvent, isDropped: boolean) => {
    if (hold.current?.id !== event.pointerId) return;
    if (hold.current.isLifted && isDropped && !locked && carried !== null) onDrop(carried, event.clientX, event.clientY);
    hold.current = null;
    setCarried(null);
  };

  const pots = [...kinds.map((_, i) => i + 1), 0];
  return (
    <div
      ref={box}
      className="gp-pots"
      role="group"
      aria-label={label}
      style={{ '--b': `${room.button}px`, '--c': `${room.cell}px`, left: room.pots.x, top: room.pots.y, width: room.pots.width, gridTemplateColumns: `repeat(${room.buttonCols}, ${room.button}px)` } as CSSProperties}
      onPointerMove={(event) => {
        const held = hold.current;
        if (held?.id !== event.pointerId) return;
        if (!held.isLifted && Math.hypot(event.clientX - held.x, event.clientY - held.y) > LIFT) {
          held.isLifted = true;
          setCarried(chosen);
        }
        follow(event);
      }}
      onPointerUp={(event) => release(event, true)}
      onPointerCancel={(event) => release(event, false)}
    >
      {kinds.length > 0 &&
        pots.map((kind) => (
          <button
            key={kind}
            type="button"
            className="gp-button"
            data-pot={kind}
            data-look={kind === 0 ? 'sponge' : isMosaic ? 'tile' : 'pot'}
            aria-pressed={chosen === kind}
            aria-label={nameOf(kind)}
            aria-keyshortcuts={String(kind)}
            onPointerDown={(event) => take(event, kind)}
            onClick={({ detail }) => detail === 0 && !locked && onChoose(kind)}
          >
            {kind === 0 ? <Sponge /> : isMosaic ? <Piece kind={kinds[kind - 1]!} sign={signs} /> : <Puddle kind={kinds[kind - 1]!} sign={signs} />}
            {chosen === kind && kind !== 0 && !isMosaic && <Brush paint={kinds[kind - 1]!.paint} />}
          </button>
        ))}
      {children}
      <span ref={ghost} className="gp-ghost" hidden={carried === null} aria-hidden="true">
        {carried !== null && (carried === 0 ? <Sponge /> : <Piece kind={kinds[carried - 1]!} sign={signs} />)}
      </span>
    </div>
  );
}

interface ToolButtonProps {
  label: string;
  look: 'compare' | 'finish';
  /** It would like to be pressed. */
  isCalling?: boolean;
  /** There is nothing to do for it yet. */
  isResting?: boolean;
  onPress(): void;
  children: ReactNode;
}

export function ToolButton({ label, look, isCalling = false, isResting = false, onPress, children }: ToolButtonProps) {
  return (
    <button type="button" className="gp-button" data-look={look} data-calling={isCalling || undefined} data-resting={isResting || undefined} disabled={isResting} aria-label={label} {...usePress(onPress)}>
      {children}
    </button>
  );
}

/** A lens that finds out whether two things are equal. */
export const Lens = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M66 66L82 82" stroke="#ffd98a" strokeWidth="15" strokeLinecap="round" />
    <circle cx="44" cy="43" r="27" fill="#fff" opacity="0.96" />
    <circle cx="44" cy="43" r="27" fill="none" stroke="#fff" strokeWidth="7" />
    <path d="M33 36.5H55M33 49.5H55" stroke="#1e2a5a" strokeWidth="7.5" strokeLinecap="round" />
  </svg>
);
