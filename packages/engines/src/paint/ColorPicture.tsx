import { useId, type CSSProperties, type ReactNode } from 'react';
import type { Paint, Pattern } from './fields.ts';
import { INKS } from './inks.ts';
import type { Part, Picture } from './pictures/index.ts';

/** The colour of a thick, friendly line. */
const LINE = '#2C3A74';

const MOTIFS: Record<Exclude<Pattern, 'plain'>, { size: number; turn: number; d: string }> = {
  dots: { size: 18, turn: 45, d: 'M5 9a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z' },
  stripes: { size: 14, turn: 45, d: 'M0 0H6V14H0Z' },
  hearts: { size: 22, turn: 0, d: 'M11 17C5 12 3 9 3 7C3 3 9 3 11 7C13 3 19 3 19 7C19 9 17 12 11 17Z' },
};
function Motif({ id, color, pattern }: Paint & { id: string }) {
  if (pattern === 'plain') return null;
  const { size, turn, d } = MOTIFS[pattern];
  const { base, light, deep } = INKS[color];
  return (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`rotate(${turn})`}>
      <path d={`M0 0H${size}V${size}H0Z`} fill={base} />
      <path d={d} fill={color === 'white' ? deep : light} />
    </pattern>
  );
}

/** A spot of paint that shows a pattern. */
export function PatternLook({ color, pattern }: Paint) {
  const id = useId();
  const drop = 'M34 4C52 2 62 16 60 34C58 54 42 62 26 58C8 54 2 40 6 24C8 12 18 6 34 4Z';
  return (
    <svg viewBox="0 0 64 64" aria-hidden>
      <Motif id={id} color={color} pattern={pattern} />
      <path d={drop} fill={pattern === 'plain' ? INKS[color].base : `url(#${id})`} stroke={LINE} strokeWidth={3} />
      <ellipse cx="22" cy="17" rx="8" ry="4.5" fill="#fff" opacity=".7" transform="rotate(-32 22 17)" />
    </svg>
  );
}

const keyOf = ({ color, pattern }: Paint) => `${color}-${pattern}`;

export interface ColorPictureProps {
  picture: Picture;
  /** By the number of the field. */
  paints: ReadonlyMap<number, Paint>;
  /** Fields become buttons, or get something on top. */
  wrap?(index: number, field: ReactNode): ReactNode;
  /** Black lines on white, for a printer. */
  isPaper?: boolean;
  className?: string;
  label?: string;
  children?: ReactNode;
}

/** A picture to colour in. A coloured field looks like a soft toy: light at its upper left, shade at its lower right. */
export function ColorPicture({ picture: { width, height, parts }, paints, wrap, isPaper = false, className, label, children }: ColorPictureProps) {
  const id = useId().replace(/[^\w-]/g, '');
  const used = new Map([...paints.values()].filter(({ pattern }) => pattern !== 'plain').map((paint) => [keyOf(paint), paint]));
  let number = -1;
  const clips = new Map<string, string>();
  const clipOf = (inside?: string) => {
    if (!inside) return undefined;
    if (!clips.has(inside)) clips.set(inside, `${id}-in${clips.size}`);
    return `url(#${clips.get(inside)})`;
  };
  const drawn = parts.map((part, i) => {
    const clip = clipOf(part.inside);
    if (part.kind !== 'field') return <Detail key={i} part={part} clip={clip} isPaper={isPaper} />;
    number += 1;
    const paint = paints.get(number);
    const fill = !paint ? (isPaper ? '#fff' : `url(#${id}-blank)`) : paint.pattern === 'plain' ? INKS[paint.color].base : `url(#${id}-${keyOf(paint)})`;
    const look = (
      <>
        <path d={part.d} fill={fill} />
        {paint && !isPaper && <path d={part.d} fill={`url(#${id}-volume)`} />}
      </>
    );
    const field = wrap ? wrap(number, look) : look;
    return (
      <g key={i} clipPath={clip}>
        {field}
        <path d={part.d} fill="none" stroke={isPaper ? '#111' : LINE} strokeWidth={5} strokeLinejoin="round" pointerEvents="none" />
      </g>
    );
  });
  return (
    <svg viewBox={`-6 -6 ${width + 12} ${height + 12}`} className={className} role={label ? 'group' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ '--field-line': isPaper ? '#111' : LINE } as CSSProperties}>
      <defs>
        <radialGradient id={`${id}-volume`} cx=".3" cy=".22" r=".95">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" />
          <stop offset=".4" stopColor="#fff" stopOpacity=".06" />
          <stop offset=".7" stopColor="#47249E" stopOpacity="0" />
          <stop offset="1" stopColor="#47249E" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id={`${id}-blank`} x1="0" y1="0" x2="1" y2="1">
          <stop offset=".4" stopColor="#fff" />
          <stop offset="1" stopColor="#EEF1FC" />
        </linearGradient>
        <clipPath id={`${id}-sheet`}>
          <path d={`M-2.5 -2.5H${width + 2.5}V${height + 2.5}H-2.5Z`} />
        </clipPath>
        {[...clips].map(([d, key]) => (
          <clipPath key={key} id={key}>
            <path d={d} />
          </clipPath>
        ))}
        {[...used].map(([key, { color, pattern }]) => {
          return <Motif key={key} id={`${id}-${key}`} color={color} pattern={pattern} />;
        })}
      </defs>
      <g clipPath={`url(#${id}-sheet)`}>{drawn}</g>
      {children}
    </svg>
  );
}

function Detail({ part: { kind, d, width }, clip, isPaper }: { part: Part; clip?: string; isPaper: boolean }) {
  const color = isPaper ? '#111' : LINE;
  if (kind === 'line') return <path d={d} clipPath={clip} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />;
  return <path d={d} fill={kind === 'ink' ? color : '#fff'} pointerEvents="none" />;
}
