// The board itself: wood, water, slopes, holes and walls. It is drawn once, in hundredths of a place, as it
// lies on the screen, so the light comes from the upper left however the board is turned.
import { useId } from 'react';
import { BALL, HOLE, placesOf, rampsOf, type Board, type Point, type Wall } from './board.ts';
import { FRAME, seen, seenWay, type View } from './layout.ts';

const N = 100;
const box = ({ cols, rows, turned }: View) => ({ width: (turned ? rows : cols) * N, height: (turned ? cols : rows) * N });

/** The colours of the walls: a set for every level. */
export type WallPaint = 'leaf' | 'turquoise' | 'purple';
const PAINTS: Record<WallPaint, { light: string; base: string; deep: string }> = {
  leaf: { light: '#C6F08F', base: '#6FCF5F', deep: '#2E9E5B' },
  turquoise: { light: '#A5F3E8', base: '#2CC7B6', deep: '#0E8F86' },
  purple: { light: '#DCCBFF', base: '#9A70F8', deep: '#6938D9' },
};

/** A board for the floor, the long way round. */
const PLANK = 100;

export function Floor({ board, view }: { board: Board; view: View }) {
  const shape = useId();
  const { width, height } = box(view);
  const at = (point: Point) => {
    const { x, y } = seen(view, point);
    return { x: x * N, y: y * N };
  };
  const place = (point: Point) => {
    const { x, y } = at(point);
    return { x: x - N / 2, y: y - N / 2 };
  };
  const planks = Math.round(height / PLANK);
  const goal = at(board.goal);
  const start = at(board.start);
  const hole = (HOLE + 0.03) * N;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="bl-floor" aria-hidden="true">
      <defs>
        <linearGradient id="bl-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF0D2" />
          <stop offset="1" stopColor="#F5CF93" />
        </linearGradient>
        <radialGradient id="bl-hole" cx="42%" cy="36%" r="70%">
          <stop offset="0" stopColor="#160F3C" />
          <stop offset="0.7" stopColor="#33216B" />
          <stop offset="1" stopColor="#5A3A86" />
        </radialGradient>
        <linearGradient id="bl-water" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7FD3FF" />
          <stop offset="1" stopColor="#2E86F0" />
        </linearGradient>
        <radialGradient id="bl-dish" cx="60%" cy="66%" r="62%">
          <stop offset="0" stopColor="#FFF0B8" />
          <stop offset="0.7" stopColor="#FFD35C" />
          <stop offset="1" stopColor="#E89A1C" />
        </radialGradient>
        <linearGradient id="bl-ramp-x" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFDF4" />
          <stop offset="1" stopColor="#E9AC58" />
        </linearGradient>
        <clipPath id={shape}>
          <rect width={width} height={height} rx="26" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${shape})`}>
        <rect width={width} height={height} fill="url(#bl-wood)" />
        {Array.from({ length: planks }, (_, i) => (
          <g key={i} transform={`translate(0 ${i * PLANK})`}>
            {i % 2 === 1 && <rect width={width} height={PLANK} fill="#E0A457" opacity="0.16" />}
            {i > 0 && <path d={`M0 0H${width}`} stroke="#C98A4B" strokeWidth="2.6" opacity="0.5" />}
            {i > 0 && <path d={`M0 2.6H${width}`} stroke="#fff" strokeWidth="2" opacity="0.6" />}
            <path
              d={`M${20 + ((i * 137) % 90)} 34q60 -12 130 0t150 2M${width * 0.52 + ((i * 71) % 60)} 68q50 10 110 -2t120 4`}
              fill="none"
              stroke="#C98A4B"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.28"
            />
          </g>
        ))}

        {rampsOf(board).map(({ top, length }) => {
          const down = seenWay(view, top.down);
          const { x, y } = at(top);
          return (
            <g key={`${top.x},${top.y}`} transform={`translate(${x} ${y}) rotate(${(Math.atan2(down.y, down.x) * 180) / Math.PI})`}>
              <rect x="-48" y="-47" width={length * N - 4} height="94" rx="12" fill="url(#bl-ramp-x)" />
              {Array.from({ length: length * 2 }, (_, i) => (
                <path key={i} d={`M${i * 50 - 32} -18l18 18l-18 18`} fill="none" stroke="#B9793E" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" opacity={0.35 + (0.45 * (i + 1)) / (length * 2)} />
              ))}
            </g>
          );
        })}

        {board.waters.map((water) => {
          const ends = [placesOf(water)[0]!, placesOf(water).at(-1)!].map(place);
          const [x, y] = [Math.min(ends[0]!.x, ends[1]!.x), Math.min(ends[0]!.y, ends[1]!.y)];
          const [w, h] = [Math.abs(ends[0]!.x - ends[1]!.x) + N, Math.abs(ends[0]!.y - ends[1]!.y) + N];
          const isTall = h >= w;
          const bed = { x: x + (isTall ? 5 : -30), y: y + (isTall ? -30 : 5), width: w + (isTall ? -10 : 60), height: h + (isTall ? 60 : -10), rx: 30 };
          return (
            <g key={`${water.x},${water.y}`}>
              <rect {...bed} fill="#C98A4B" transform="translate(-3 -3)" />
              <rect {...bed} fill="#FFF7E3" transform="translate(3 3)" />
              <rect {...bed} fill="url(#bl-water)" />
              <rect {...bed} x={bed.x + 7} y={bed.y + 9} fill="none" stroke="#1D5FC4" strokeWidth="12" opacity="0.18" />
              {Array.from({ length: water.length * 2 }, (_, i) => {
                const [dx, dy] = [isTall ? 28 + (i % 2) * 24 : i * 50 + 12, isTall ? i * 50 + 28 : 34 + (i % 2) * 34];
                return <path key={i} d={`M${x + dx} ${y + dy}q8 -7 16 0t16 0`} fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" opacity="0.65" />;
              })}
            </g>
          );
        })}

        {/* Where the ball began. */}
        <circle cx={start.x} cy={start.y} r="35" fill="#fff" opacity="0.5" />
        <circle cx={start.x} cy={start.y} r="35" fill="none" stroke="#FF8D84" strokeWidth="6" strokeDasharray="15 12.5" strokeLinecap="round" />

        {/* The dish at the big flag. */}
        <circle cx={goal.x} cy={goal.y + 2} r="42" fill="#C9750F" opacity="0.35" />
        <circle cx={goal.x} cy={goal.y} r="41" fill="#FFE9A6" />
        <circle cx={goal.x} cy={goal.y} r="33" fill="url(#bl-dish)" />
        <path d={`M${goal.x - 25} ${goal.y + 12}A28 28 0 0 1 ${goal.x + 9} ${goal.y - 26.5}`} fill="none" stroke="#B96A0C" strokeWidth="6" strokeLinecap="round" opacity="0.4" />

        {board.holes.map((entry) => {
          const { x, y } = at(entry);
          return (
            <g key={`${entry.x},${entry.y}`} transform={`translate(${x} ${y})`}>
              <circle r={hole + 6} fill="#D9A25C" transform="translate(-1.6 -1.6)" />
              <circle r={hole + 6} fill="#FFFBEF" transform="translate(2 2)" />
              <circle r={hole + 3} fill="#B9793E" />
              <circle r={hole} fill="url(#bl-hole)" />
              <path d={`M${hole * 0.8} ${-hole * 0.3}A${hole * 0.86} ${hole * 0.86} 0 0 1 ${-hole * 0.3} ${hole * 0.8}A${hole * 1.05} ${hole * 1.05} 0 0 0 ${hole * 0.8} ${-hole * 0.3}Z`} fill="#A57BD0" opacity="0.75" />
            </g>
          );
        })}

        {/* The frame keeps the sun off the edge. */}
        <path d={`M0 ${height}V0H${width}`} fill="none" stroke="#A8693A" strokeWidth="22" opacity="0.28" />
        <Lines walls={board.walls} view={view} width={26} color="#A8693A" opacity={0.3} shift={[9, 12]} />
      </g>
    </svg>
  );
}

function Lines({ walls, view, width, color, opacity, shift: [dx, dy] }: { walls: readonly Wall[]; view: View; width: number; color: string; opacity?: number; shift: [number, number] }) {
  const d = walls
    .map(({ from, to }) => {
      const [a, b] = [seen(view, from), seen(view, to)];
      return `M${a.x * N + dx} ${a.y * N + dy}L${b.x * N + dx} ${b.y * N + dy}`;
    })
    .join('');
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />;
}

/** Walls are Ones: capsules of vinyl. Whoever they touch the frame with, they grow out of it. */
export function Walls({ board, view, paint }: { board: Board; view: View; paint: WallPaint }) {
  const { width, height } = box(view);
  const { light, base, deep } = PAINTS[paint];
  const rim = FRAME * N * 0.3;
  const { walls } = board;
  return (
    <svg viewBox={`${-rim} ${-rim} ${width + 2 * rim} ${height + 2 * rim}`} className="bl-walls" aria-hidden="true">
      <Lines walls={walls} view={view} width={21} color={deep} shift={[1, 5]} />
      <Lines walls={walls} view={view} width={20} color={base} shift={[0, -1]} />
      <Lines walls={walls} view={view} width={8.5} color={light} shift={[-2.6, -4.4]} />
      {walls.map(({ from, to }) => {
        const [a, b] = [seen(view, from), seen(view, to)];
        const first = a.x + a.y <= b.x + b.y ? a : b;
        const isLying = Math.abs(a.y - b.y) < 0.01;
        const [x, y] = [first.x * N, first.y * N];
        return (
          <path key={`${x},${y},${isLying}`} d={isLying ? `M${x + 12} ${y - 5.4}h22` : `M${x - 3.4} ${y + 12}v22`} stroke="#fff" strokeWidth="4.4" strokeLinecap="round" opacity="0.85" />
        );
      })}
    </svg>
  );
}

/** Pixels across the ball, a little more than its body: toys look plump. */
export const ballSize = (cell: number) => 2 * BALL * cell * 1.1;
