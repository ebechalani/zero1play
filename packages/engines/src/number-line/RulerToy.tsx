import { useId, type CSSProperties } from 'react';
import { marksOf, type Line } from './line.ts';
import { xOf, type RulerShape } from './shape.ts';

export interface RulerToyProps {
  line: Line;
  shape: RulerShape;
  /** Which numbers are written on it. */
  shows(mark: number): boolean;
  /** Which marks can be seen at all. */
  hasMark(mark: number): boolean;
  write(value: number): string;
  /** The mark below the flag. */
  lit?: number | null;
}

/** A long ruler of yellow vinyl, drawn in pixels, so that marks and numbers are sharp on every screen. */
export function RulerToy({ line, shape, shows, hasMark, write, lit = null }: RulerToyProps) {
  const id = useId();
  const { length, thick, font, gap } = shape;
  const lip = Math.round(thick * 0.1);
  const round = Math.min(thick * 0.24, 26);
  const wide = Math.max(2.5, Math.min(gap * 0.16, thick * 0.045));
  return (
    <svg className="nl-ruler" width={length} height={thick} viewBox={`0 0 ${length} ${thick}`} aria-hidden>
      <defs>
        <linearGradient id={`${id}top`} x2="0" y2="1">
          <stop offset="0" stopColor="#FFF0BF" />
          <stop offset=".3" stopColor="#FFD764" />
          <stop offset="1" stopColor="#FBBA2A" />
        </linearGradient>
      </defs>
      <rect y={lip} width={length} height={thick - lip} rx={round} fill="#C9620F" />
      <rect y={lip * 0.4} width={length} height={thick - lip * 1.3} rx={round} fill="#F08C1A" />
      <rect width={length} height={thick - lip} rx={round} fill={`url(#${id}top)`} />
      <rect x={round * 0.7} y={thick * 0.045} width={length - round * 1.4} height={thick * 0.045} rx={thick * 0.022} fill="#FFF" opacity=".75" />
      {marksOf(line).filter(hasMark).map((mark) => {
        const x = xOf(shape, line, mark);
        const isLong = (mark - line.from) % line.written === 0;
        const long = thick * (isLong ? 0.33 : 0.2);
        return (
          <g key={mark}>
            <line x1={x} x2={x} y1={wide / 2 + 1} y2={long} stroke={mark === lit ? '#D6304F' : '#8A4712'} strokeWidth={mark === lit ? wide * 1.7 : isLong ? wide * 1.2 : wide} strokeLinecap="round" />
            {shows(mark) && <text className="nl-ruler-number" x={x} y={thick * 0.6 + font * 0.36} textAnchor="middle" fontSize={font}>{write(mark)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export interface TagsProps {
  line: Line;
  shape: RulerShape;
  /** Numbers that hang below the ruler. */
  tags: readonly { value: number; look: 'near' | 'right' | 'seen' }[];
  write(value: number): string;
}

/** Labels below the ruler: the numbers around as a hint, the number that was found, and what a flag has discovered by mistake. */
export function Tags({ line, shape, tags, write }: TagsProps) {
  const middle = tags.find(({ look }) => look === 'right') ?? null;
  const near = tags.filter(({ look }) => look === 'near');
  return tags.map(({ value, look }) => {
    // Two labels beside each other lean outwards, so that both can be read.
    const lean = look !== 'near' ? 0 : (middle ? value < middle.value : near.length > 1 ? value === near[0].value : false) ? -1 : near.length > 1 || middle ? 1 : 0;
    return (
      <span key={`${look} ${value}`} className="nl-tag" data-look={look} style={{ left: xOf(shape, line, value), top: shape.top + shape.thick, height: shape.tag, fontSize: shape.tag * 0.58, '--lean': `${lean * (middle ? 1.15 : 0.36) * 100}%` } as CSSProperties}>
        <i /><b>{write(value)}</b>
      </span>
    );
  });
}
