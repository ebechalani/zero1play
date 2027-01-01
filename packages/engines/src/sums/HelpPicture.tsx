// The picture that helps with a sum. Dots with volume, and a line with jumps.
import { UNKNOWN } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SumHelp } from './help.ts';

const Paints = () => (
  <defs>
    {(
      [
        ['one', '#CDB8FF', '#7D4CEE', '#5B2CC4'],
        ['two', '#FFE08A', '#FBBF24', '#E07A16'],
        ['gone', '#FFFFFF', '#E3E8FA', '#B9C7EE'],
      ] as const
    ).map(([id, light, base, deep]) => (
      <radialGradient key={id} id={`sm-dot-${id}`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor={light} />
        <stop offset="0.45" stopColor={base} />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    ))}
  </defs>
);

type DotLook = 'one' | 'two' | 'gone' | 'empty';
function Dot({ x, y, r, look }: { x: number; y: number; r: number; look: DotLook }) {
  if (look === 'empty') return <circle cx={x} cy={y} r={r * 0.86} fill="#e3e8fa" stroke="#c4cff0" strokeWidth={r * 0.12} />;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={`url(#sm-dot-${look})`} />
      {look === 'gone' ? (
        <path d={`M${x - r * 0.5} ${y + r * 0.5} ${x + r * 0.5} ${y - r * 0.5}`} stroke="#E0455A" strokeWidth={r * 0.3} strokeLinecap="round" />
      ) : (
        <ellipse cx={x - r * 0.34} cy={y - r * 0.42} rx={r * 0.26} ry={r * 0.14} transform={`rotate(-30 ${x - r * 0.34} ${y - r * 0.42})`} fill="#fff" opacity="0.8" />
      )}
    </g>
  );
}

/** Two frames with ten places each. What is taken away is crossed out, from the end. */
function Frames({ first, second, takes }: { first: number; second: number; takes: boolean }) {
  const all = takes ? first : first + second;
  const frames = all > 10 ? 2 : 1;
  const lookOf = (i: number): DotLook => (i >= all ? 'empty' : takes ? (i >= first - second ? 'gone' : 'one') : i < first ? 'one' : 'two');
  return (
    <svg viewBox={`0 0 ${frames * 116 - 6} 50`} aria-hidden>
      <Paints />
      {Array.from({ length: frames }, (_, frame) => (
        <g key={frame} transform={`translate(${frame * 116} 0)`}>
          <rect width="110" height="50" rx="11" fill="#cbd6f6" />
          <rect width="110" height="47" rx="11" fill="#f1f5ff" />
          {Array.from({ length: 10 }, (_, i) => (
            <Dot key={i} x={13 + (i % 5) * 21} y={13 + Math.floor(i / 5) * 21} r={8.6} look={lookOf(frame * 10 + i)} />
          ))}
        </g>
      ))}
    </svg>
  );
}

/**
 * Rows with the same number of dots. After five there is a gap, so that nobody has to count them one by one.
 * Many short rows stand beside each other instead: a lying picture has more room, so the dots are larger.
 */
function Rows({ rows, cols }: { rows: number; cols: number }) {
  const isTurned = rows > cols;
  const [across, down] = isTurned ? [rows, cols] : [cols, rows];
  const place = (i: number) => 8 + i * 13 + (i >= 5 ? 5 : 0);
  return (
    <svg viewBox={`0 0 ${place(across - 1) + 8} ${place(down - 1) + 8}`} aria-hidden>
      <Paints />
      {Array.from({ length: rows }, (_, row) =>
        Array.from({ length: cols }, (_, col) => <Dot key={`${row}-${col}`} x={place(isTurned ? row : col)} y={place(isTurned ? col : row)} r={5.7} look={row % 2 ? 'two' : 'one'} />),
      )}
    </svg>
  );
}

const WIDTH = 300;
/** Jumps on a line of numbers. The last number is still a question. */
function Jumps({ stops, isKnown }: { stops: number[]; isKnown: boolean }) {
  const { t, n } = useLocale();
  const [low, high] = [Math.min(...stops), Math.max(...stops)];
  // Small jumps would be too narrow for their names, so every jump gets a part of the line for itself.
  const jumps = stops.slice(1).map((stop, i) => Math.abs(stop - stops[i]));
  const share = jumps.map((size) => 0.5 / jumps.length + (0.5 * size) / (high - low));
  const isUp = stops[1] > stops[0];
  const room = WIDTH - 64;
  const places = stops.map((_, i) => share.slice(0, i).reduce((sum, value) => sum + value, 0) * room).map((x) => (isUp ? 32 + x : WIDTH - 32 - x));
  return (
    <svg viewBox={`0 0 ${WIDTH} 92`} aria-hidden>
      <Paints />
      <rect x="4" y="54" width={WIDTH - 8} height="11" rx="5.5" fill="#b9c7ee" />
      <rect x="4" y="52" width={WIDTH - 8} height="9.5" rx="4.75" fill="#dfe6fb" />
      {jumps.map((size, i) => {
        const [from, to] = [places[i], places[i + 1]];
        const middle = (from + to) / 2;
        const top = 30 - Math.min(18, Math.abs(to - from) * 0.12);
        return (
          <g key={i}>
            <path d={`M${from} 48C${from} ${top} ${to} ${top} ${to} 48`} fill="none" stroke={i % 2 ? '#F08C1A' : '#14B8A6'} strokeWidth="5" strokeLinecap="round" />
            <text x={middle} y={top + 2} textAnchor="middle" className="sm-jump-size">{`${isUp ? '+' : '−'}${n(size)}`}</text>
          </g>
        );
      })}
      {stops.map((stop, i) => (
        <g key={stop}>
          <Dot x={places[i]} y={56} r={7.5} look={i === 0 ? 'one' : 'two'} />
          <text x={places[i]} y="86" textAnchor="middle" className="sm-jump-stop">{i < stops.length - 1 || isKnown ? n(stop) : t(UNKNOWN)}</text>
        </g>
      ))}
    </svg>
  );
}

/** `takes`: the second number leaves. `isKnown`: the answer was found, so it may be shown. */
export function HelpPicture({ help, takes, isKnown }: { help: SumHelp; takes: boolean; isKnown: boolean }) {
  return (
    <span className="sm-help" data-kind={help.kind} dir="ltr">
      {help.kind === 'frames' && <Frames first={help.first} second={help.second} takes={takes} />}
      {help.kind === 'rows' && <Rows rows={help.rows} cols={help.cols} />}
      {help.kind === 'jumps' && <Jumps stops={help.stops} isKnown={isKnown} />}
    </span>
  );
}
