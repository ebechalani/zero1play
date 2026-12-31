import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { usePress } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { edgeOf, numberAt, spotIn, type Shot } from './board.ts';
import { S } from './strings.ts';
import { PAINTS } from './table.ts';

/** From the middle to the edge: light, base, deep, and the colour of the number. */
const COLOURS = [
  ['#FFEDB0', '#FBBF24', '#E88A17', '#1E2A5A'],
  ['#FFB3A9', '#FF7A76', '#E0455A', '#1E2A5A'],
  ['#FFFFFF', '#F1F5FF', '#CBD6F5', '#1E2A5A'],
  ['#93B8FF', '#3E74F0', '#1B46B8', '#FFFFFF'],
] as const;

/** The target as it is painted. Units are hundredths of its radius. */
export function BoardPicture({ rings, plain = false }: { rings: readonly number[]; plain?: boolean }) {
  const { n } = useLocale();
  const count = rings.length;
  const size = ((100 * (1 - edgeOf(0, count))) / (count - 1)) * (plain ? 0.8 : 0.66);
  return (
    <svg viewBox="-108 -108 216 220" aria-hidden>
      {!plain && (
        <>
          <defs>
            {COLOURS.map(([light, base, deep], i) => (
              <radialGradient key={i} id={`rc-ring-${i}`} gradientUnits="userSpaceOnUse" cx="-42" cy="-58" r={175}>
                <stop offset="0" stopColor={light} />
                <stop offset="0.45" stopColor={base} />
                <stop offset="1" stopColor={deep} />
              </radialGradient>
            ))}
            <linearGradient id="rc-rim" x1="0" y1="0" x2="0.5" y2="1">
              <stop offset="0" stopColor="#FFE9C2" />
              <stop offset="0.5" stopColor="#F2C078" />
              <stop offset="1" stopColor="#C98A4B" />
            </linearGradient>
          </defs>
          <circle cy="4.5" r="107" fill="#8E5A34" />
          <circle r="107" fill="url(#rc-rim)" />
        </>
      )}
      {rings.map((_, i) => {
        const ring = count - 1 - i;
        const radius = edgeOf(ring, count) * 100;
        if (plain) return <circle key={ring} r={radius} fill={ring % 2 ? '#fff' : '#EEF2FF'} stroke="#3B4A86" strokeWidth="1.5" />;
        return (
          <g key={ring}>
            {/* Every ring lies a little higher than the one around it. */}
            {i > 0 && <circle cy="2.6" r={radius + 0.6} fill="#1E2A5A" opacity="0.22" />}
            <circle r={radius} fill={`url(#rc-ring-${ring % COLOURS.length})`} />
          </g>
        );
      })}
      {!plain && <path d="M-72-52A89 89 0 0 1-40-79.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.6" />}
      {rings.flatMap((value, ring) => {
        const at = numberAt(ring, count) * 100;
        const text = (y: number) => (
          <text key={`${ring}:${y}`} y={y} dy="0.35em" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize={ring === 0 ? size * 1.35 : size} fill={plain ? '#1E2A5A' : COLOURS[ring % COLOURS.length][3]}>
            {n(value)}
          </text>
        );
        return ring === 0 ? [text(0)] : [text(-at), text(at)];
      })}
    </svg>
  );
}

const ARROWS = { yellow: ['#FFE08A', '#FBBF24', '#DC7413'], turquoise: ['#A6F0E5', '#2CC7B6', '#0B7F84'], pink: ['#FFC9DF', '#FF8FBC', '#C9427F'], leaf: ['#C9F09A', '#68CC62', '#1F7F4C'], orange: ['#FFD0A1', '#FF9640', '#C9540F'] } as const;

/** A toy arrow that points to the upper left, with a rubber cup at its tip. The tip is at 0, 0. */
export function ArrowPicture({ index }: { index: number }) {
  const [light, base, deep] = ARROWS[PAINTS[index % PAINTS.length]];
  return (
    <svg viewBox="-12 -12 72 72" aria-hidden>
      <g transform="rotate(45)">
        <rect x="6" y="-3" width="50" height="6" rx="3" fill="#C98A4B" />
        <rect x="6" y="-3" width="50" height="2.6" rx="1.3" fill="#FFE9C2" />
        <path d="M42-2.5 50-11H66L58-2.5ZM42 2.5 50 11H66L58 2.5Z" fill={base} stroke={base} strokeWidth="2" strokeLinejoin="round" />
        <path d="M42 2.5 50 11H66L58 2.5Z" fill={deep} stroke={deep} strokeWidth="2" strokeLinejoin="round" />
        <path d="M0-10c5 1 8 4 11 6.5v7C8 6 5 9 0 10-3 7-3-7 0-10Z" fill={base} />
        <path d="M0-10c5 1 8 4 11 6.5V0H-2C-2.2-4-1.5-8.5 0-10Z" fill={light} />
      </g>
    </svg>
  );
}

interface BoardProps {
  rings: readonly number[];
  shots: readonly Shot[];
  hinted: number | null;
  onThrow(shot: Shot): void;
}

/** The target to throw at. An arrow always hits where somebody taps. With keys every ring is a button. */
export function Board({ rings, shots, hinted, onThrow }: BoardProps) {
  const { t, n } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  /** Where the finger is, and when it came there. */
  const finger = useRef({ x: 0, y: 0, isFresh: false });
  const remember = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = box.current!.getBoundingClientRect();
    finger.current = { x: ((clientX - left) / width) * 2 - 1, y: ((clientY - top) / height) * 2 - 1, isFresh: true };
  };
  const press = (ring: number) => {
    const { x, y, isFresh } = finger.current;
    finger.current.isFresh = false;
    onThrow(isFresh ? { ring, x, y } : spotIn(ring, rings.length, shots.length));
  };
  return (
    <div className="rc-board" role="group" aria-label={t(S.target)} dir="ltr">
      <BoardPicture rings={rings} />
      <div ref={box} className="rc-rings" onPointerDown={remember} onPointerUp={remember} onKeyDown={() => (finger.current.isFresh = false)}>
        {/* The widest one lies at the bottom. */}
        {rings.map((_, i) => rings.length - 1 - i).map((ring) => (
          <Ring key={ring} label={t(S.ring, { n: n(rings[ring]) })} radius={edgeOf(ring, rings.length)} glows={hinted === ring} onPress={() => press(ring)} />
        ))}
        {shots.map(({ x, y }, i) => (
          <span key={i} className="rc-shot" style={{ left: `${(x + 1) * 50}%`, top: `${(y + 1) * 50}%` }}>
            <ArrowPicture index={i} />
          </span>
        ))}
      </div>
    </div>
  );
}

function Ring({ label, radius, glows, onPress }: { label: string; radius: number; glows: boolean; onPress(): void }) {
  const press = usePress<HTMLButtonElement>(onPress);
  return <button type="button" className="rc-ring" aria-label={label} data-glow={glows || undefined} style={{ '--edge': `${(1 - radius) * 50}%` } as CSSProperties} {...press} />;
}
