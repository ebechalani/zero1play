import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { Room } from './layout.ts';
import type { PaintName } from './paints.ts';
import { Toy } from './Toys.tsx';

/** From here on a finger carries something and does not only tap. Pixels. */
const LIFT = 14;

const Pot = ({ paint }: { paint: PaintName }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M9 36H91L84 86Q83 97 71 97H29Q17 97 16 86Z" fill="#8fa3d8" />
    <path d="M9 33H91L84 83Q83 94 71 94H29Q17 94 16 83Z" fill={`url(#mc-${paint})`} />
    <path d="M22 48L27 80" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
    <ellipse cx="50" cy="30" rx="45" ry="24" fill="#a9b7e2" />
    <ellipse cx="50" cy="27" rx="45" ry="24" fill="url(#mc-rim)" />
    <ellipse cx="50" cy="28" rx="37" ry="17.5" fill={`url(#mc-pot-${paint})`} />
    <ellipse cx="50" cy="30.5" rx="35" ry="15" fill={`url(#mc-${paint})`} />
    <path d="M24 27Q30 18 43 17" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
    <g transform="translate(50 60) scale(0.76)">
      <Toy paint={paint} />
    </g>
  </svg>
);

const Sponge = () => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <g transform="rotate(-10 50 54)">
      <rect x="14" y="36" width="72" height="46" rx="16" fill="#8593c4" />
      <rect x="14" y="29" width="72" height="46" rx="16" fill="url(#mc-foam)" />
      <path d="M22 43Q23 35 33 35" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      {[[36, 49, 5], [52, 41, 3.4], [49, 62, 5.4], [67, 48, 6], [71, 64, 3.4], [31, 63, 3.4]].map(([x, y, r]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r! * 0.8} fill="#8593c4" opacity="0.55" />)}
    </g>
    {[[78, 20, 8], [91, 34, 5], [16, 88, 5.4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff" stroke="#b7c4e6" strokeWidth="2.6" />)}
  </svg>
);

/** What a finger carries over to the board. */
const Drop = ({ paint }: { paint: PaintName }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 4C62 26 84 40 84 62A34 34 0 0 1 16 62C16 40 38 26 50 4Z" fill={`url(#mc-pot-${paint})`} />
    <path d="M50 4C62 26 82 40 82 60A32 32 0 0 1 18 60C18 40 38 26 50 4Z" fill={`url(#mc-${paint})`} />
    <path d="M30 60Q30 48 39 40" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
    <g transform="translate(50 64) scale(0.42)">
      <Toy paint={paint} />
    </g>
  </svg>
);

interface PotsProps {
  room: Room;
  label: string;
  paints: PaintName[];
  hasSponge: boolean;
  /** Number of a colour, or 0 for the sponge. */
  chosen: number;
  /** The colours that go well at the place of a hint. The others step back. */
  fits: readonly number[] | null;
  nameOf(colour: number): string;
  onChoose(colour: number): void;
  /** Something was carried from here to a place of the window. */
  onDrop(colour: number, clientX: number, clientY: number): void;
  locked: boolean;
}

/** Pots of paint, and the sponge. A tap chooses, and a pull carries a drop straight to a place. */
export function Pots({ room: { pots }, label, paints, hasSponge, chosen, fits, nameOf, onChoose, onDrop, locked }: PotsProps) {
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const hold = useRef<{ id: number; colour: number; x: number; y: number; isLifted: boolean } | null>(null);
  const [carried, setCarried] = useState<number | null>(null);

  const take = (event: PointerEvent, colour: number) => {
    if (locked || event.button !== 0) return;
    onChoose(colour);
    // Only one finger at a time carries something. A second one can still choose.
    if (hold.current) return;
    box.current!.setPointerCapture(event.pointerId);
    hold.current = { id: event.pointerId, colour, x: event.clientX, y: event.clientY, isLifted: false };
  };
  const release = (event: PointerEvent, isDropped: boolean) => {
    const held = hold.current;
    if (held?.id !== event.pointerId) return;
    hold.current = null;
    setCarried(null);
    if (held.isLifted && isDropped && !locked) onDrop(held.colour, event.clientX, event.clientY);
  };

  return (
    <div
      ref={box}
      className="mc-pots"
      role="group"
      aria-label={label}
      style={{ '--b': `${pots.size}px`, left: pots.x, top: pots.y, gap: pots.gap, gridTemplateColumns: `repeat(${pots.cols}, ${pots.size}px)` } as CSSProperties}
      onPointerMove={(event) => {
        const held = hold.current;
        if (held?.id !== event.pointerId) return;
        if (!held.isLifted && Math.hypot(event.clientX - held.x, event.clientY - held.y) > LIFT) {
          held.isLifted = true;
          setCarried(held.colour);
        }
        const { left, top } = box.current!.getBoundingClientRect();
        if (ghost.current) ghost.current.style.transform = `translate(${event.clientX - left}px, ${event.clientY - top}px)`;
      }}
      onPointerUp={(event) => release(event, true)}
      onPointerCancel={(event) => release(event, false)}
    >
      {[...paints.map((_, i) => i + 1), ...(hasSponge ? [0] : [])].map((colour) => (
        <button
          key={colour}
          type="button"
          className="mc-pot"
          data-pot={colour}
          data-fits={fits?.includes(colour)}
          aria-pressed={chosen === colour}
          aria-label={nameOf(colour)}
          aria-keyshortcuts={String(colour)}
          onPointerDown={(event) => take(event, colour)}
          onClick={({ detail }) => detail === 0 && !locked && onChoose(colour)}
        >
          {colour ? <Pot paint={paints[colour - 1]!} /> : <Sponge />}
        </button>
      ))}
      <span ref={ghost} className="mc-ghost" hidden={carried === null} aria-hidden="true">
        {carried !== null && (carried ? <Drop paint={paints[carried - 1]!} /> : <Sponge />)}
      </span>
    </div>
  );
}
