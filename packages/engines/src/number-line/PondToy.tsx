import { useId } from 'react';
import { stoneAt, type PondShape } from './shape.ts';

export interface Stone {
  value: number;
  /** Empty for small pebbles that nobody has written on. */
  text: string;
  look: 'plain' | 'ten' | 'goal';
}

export interface PondToyProps {
  shape: PondShape;
  width: number;
  height: number;
  stones: readonly Stone[];
  /** The stone that the friend wants to get to now. */
  glowing: number | null;
  onTouch(value: number, stone: SVGGElement): void;
}

/** The water with its stones, drawn in pixels. */
export function PondToy({ shape, width, height, stones, glowing, onTouch }: PondToyProps) {
  const id = useId();
  const { stone: wide, water } = shape;
  const ry = wide * 0.37;
  const deep = wide * 0.17;
  const paints = { plain: ['light', '#8E86C9'], ten: ['gold', '#C9620F'], goal: ['coral', '#A92B55'] } as const;
  const font = Math.min(wide * 0.42, 52);
  const edge = Math.max(4, Math.min(wide * 0.08, 9));
  const round = Math.min(44, water.height * 0.32);
  /** The lower stones lie in front. */
  const order = stones.map((stone, i) => ({ ...stone, i, ...stoneAt(shape, i) })).sort((a, b) => a.y - b.y);
  return (
    <svg className="nl-pond-toy" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <defs>
        <linearGradient id={`${id}water`} x2="0" y2="1">
          <stop offset="0" stopColor="#7FE3EE" />
          <stop offset=".5" stopColor="#35BFE0" />
          <stop offset="1" stopColor="#1C8FCB" />
        </linearGradient>
        {([['light', '#FFFFFF', '#E6E1FA', '#B9AEE8'], ['gold', '#FFF0B8', '#FFD04F', '#F29A22'], ['coral', '#FFD3CC', '#FF8A80', '#E0455A']] as const).map(([name, light, base, shade]) => (
          <radialGradient key={name} id={`${id}${name}`} cx=".32" cy=".2" r=".95">
            <stop offset="0" stopColor={light} />
            <stop offset=".55" stopColor={base} />
            <stop offset="1" stopColor={shade} />
          </radialGradient>
        ))}
      </defs>
      {/* The edge of the pool, its side, and the water in it. */}
      <rect y={water.top + 7} width={width} height={water.height - 7} rx={round} fill="#8E86C9" />
      <rect y={water.top} width={width} height={water.height - 7} rx={round} fill="#F4F1FF" />
      <rect x={edge} y={water.top + edge} width={width - 2 * edge} height={water.height - 7 - 2 * edge} rx={round - edge} fill="#1581BC" />
      <rect x={edge} y={water.top + edge + 4} width={width - 2 * edge} height={water.height - 11 - 2 * edge} rx={round - edge} fill={`url(#${id}water)`} />
      {[0.05, 0.24, 0.47, 0.66, 0.85].map((x, i) => (
        <path key={x} d={`M${width * x} ${water.top + water.height * (i % 2 === 0 ? 0.17 : 0.84)}q9-7 18 0t18 0`} fill="none" stroke="#FFF" strokeWidth="3.5" strokeLinecap="round" opacity=".6" />
      ))}
      {order.map(({ value, text, look, x, y }) => (
        <g key={value} transform={`translate(${x} ${y})`}>
          <ellipse cy={deep * 1.7} rx={wide * 0.56} ry={ry * 1.12} fill="#FFF" opacity=".3" />
          {value === glowing && <ellipse className="nl-stone-glow" cy={deep * 0.8} rx={wide * 0.62} ry={ry * 1.3} />}
          <g className="nl-stone" onPointerDown={(event) => onTouch(value, event.currentTarget)}>
            <ellipse cy={deep} rx={wide / 2} ry={ry} fill={paints[look][1]} />
            <rect x={-wide / 2} width={wide} height={deep} fill={paints[look][1]} />
            <ellipse rx={wide / 2} ry={ry} fill={`url(#${id}${paints[look][0]})`} />
            <ellipse cx={-wide * 0.24} cy={-ry * 0.58} rx={wide * 0.1} ry={ry * 0.11} transform={`rotate(-18 ${-wide * 0.24} ${-ry * 0.58})`} fill="#FFF" opacity=".95" />
            {text && !shape.hasTags && <text className="nl-stone-number" y={ry * 0.28 + font * 0.34} textAnchor="middle" fontSize={font}>{text}</text>}
          </g>
        </g>
      ))}
      {shape.hasTags && order.filter(({ text }) => text).map(({ value, text, look, x }) => (
        <g key={value} className="nl-stone-tag" data-look={look} transform={`translate(${x} ${shape.level + shape.zig + ry + deep + 15})`}>
          <rect x={-(text.length * 6 + 8)} y="-12" width={text.length * 12 + 16} height="25" rx="12" />
          <text y="7" textAnchor="middle" fontSize="19">{text}</text>
        </g>
      ))}
    </svg>
  );
}

const SHELLS = [['#FF8FBC', '#E45C99', '#FFE3EE'], ['#FFC24D', '#E8851C', '#FFF1CC'], ['#B79BFF', '#7C4BE0', '#EFE8FF']];

/** What waits at the end when nobody has chosen a picture. Every round has a shell of another colour. */
export const Shell = ({ kind }: { kind: number }) => {
  const [base, deep, light] = SHELLS[kind % SHELLS.length];
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <path d="M36 82h28l7 11H29Z" fill={deep} stroke={deep} strokeWidth="6" strokeLinejoin="round" />
      <path d="M50 88C22 82 6 60 9 41c2-10 12-12 16-9 0-13 13-20 25-20s25 7 25 20c4-3 14-1 16 9 3 19-13 41-41 47Z" fill={base} />
      <path d="M91 41c3 19-13 41-41 47C62 78 74 62 75 32c4-3 14-1 16 9Z" fill={deep} opacity=".5" />
      {['M50 80V24', 'M42 78 30 32', 'M58 78 70 32', 'M34 74 17 46', 'M66 74 83 46'].map((d) => <path key={d} d={d} stroke={light} strokeWidth="4.5" strokeLinecap="round" />)}
      <ellipse cx="30" cy="26" rx="7" ry="3.6" transform="rotate(-34 30 26)" fill="#FFF" opacity=".85" />
    </svg>
  );
};

/** A jump from stone to stone, seen from the side. */
export function Arcs({ shape, width, height, from, count, dir, look, label }: { shape: PondShape; width: number; height: number; from: number; count: number; dir: 1 | -1; look: 'done' | 'hint'; label(step: number): string }) {
  return (
    <svg className="nl-arcs" data-look={look} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const [a, b] = [stoneAt(shape, from + i * dir), stoneAt(shape, from + (i + 1) * dir)];
        const top = Math.min(a.y, b.y) - shape.stone * 0.3 - shape.hop * 1.5;
        return <path key={i} d={`M${a.x} ${a.y - shape.stone * 0.2}Q${(a.x + b.x) / 2} ${top} ${b.x} ${b.y - shape.stone * 0.2}`} />;
      })}
      {Array.from({ length: count }, (_, i) => {
        const [a, b] = [stoneAt(shape, from + i * dir), stoneAt(shape, from + (i + 1) * dir)];
        const text = label(i + 1);
        // On narrow ways only every second number has room.
        if (!text || (shape.pitch < 30 && (count - i - 1) % (shape.pitch < 18 ? 3 : 2) !== 0)) return null;
        const size = Math.max(16, Math.min(shape.pitch * 0.5, 30));
        return <text key={i} x={(a.x + b.x) / 2} y={Math.min(a.y, b.y) - shape.stone * 0.32 - shape.hop * 0.75 - size * 0.25} textAnchor="middle" fontSize={size}>{text}</text>;
      })}
    </svg>
  );
}
