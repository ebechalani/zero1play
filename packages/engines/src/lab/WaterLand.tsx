// Sea, hills, mountain and what lies in the ground. None of it moves but the water.
import { paint, Puffs, Shine, Tree, wash } from './paint.tsx';
import type { Point } from './screen.ts';
import { Layer, useRoom } from './World.tsx';
import type { WaterPlaces } from './waterPlaces.ts';

/** A line through points with round corners. */
export function bend(points: readonly Point[], round = 3): string {
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x} ${y}`;
      const next = points[i + 1];
      if (!next) return `L${x} ${y}`;
      const cut = (to: Point) => {
        const far = Math.hypot(to[0] - x, to[1] - y);
        const share = Math.min(round, far / 2) / far;
        return `${x + (to[0] - x) * share} ${y + (to[1] - y) * share}`;
      };
      return `L${cut(points[i - 1])}Q${x} ${y} ${cut(next)}`;
    })
    .join('');
}
/** A soft line through points, for rivers. */
export const stream = (points: readonly Point[]) =>
  points.reduce((path, [x, y], i) => (i === 0 ? `M${x} ${y}` : `${path} S${(points[i - 1][0] + x) / 2 + (i % 2 ? 2 : -2)} ${(points[i - 1][1] + y) / 2} ${x} ${y}`), '');

const waves = (from: number, to: number, y: number, step: number, high: number) =>
  `M${from} ${y}` + Array.from({ length: Math.ceil((to - from) / step) }, () => `q${step / 4} ${-high} ${step / 2} 0 t${step / 2} 0`).join('');

export function WaterLand({ places }: { places: WaterPlaces }) {
  const { isWide, view } = useRoom();
  const { left, top, width, height } = view;
  const [right, bottom] = [left + width, top + height];
  const [px, py] = places.peak;
  const foot = isWide ? 60 : 64;
  return (
    <>
      <Layer>
        <rect x={left} y={top} width={width} height={height} fill="url(#lab-sky)" />
        <g opacity="0.55">
          <g transform={`translate(${left + width * 0.62} ${top + 5}) scale(0.5)`}><Puffs fill="#fff" /></g>
          <g transform={`translate(${right - 7} ${top + 9}) scale(0.42)`}><Puffs fill="#fff" /></g>
        </g>
        {/* The mountain catches the clouds. */}
        <path d={`M${px + 14} ${foot} C${px + 24} ${py + 22} ${px + 30} ${py + 10} ${px + 34} ${py + 8} C${px + 40} ${py + 8} ${px + 60} ${foot - 14} ${px + 90} ${foot} Z`} fill="#A9A4E0" />
        <path d={`M${px - 42} ${foot + 2} C${px - 22} ${foot - 6} ${px - 14} ${py + 10} ${px - 5} ${py - 3} Q${px} ${py - 9} ${px + 5} ${py - 3} C${px + 14} ${py + 10} ${px + 24} ${foot - 8} ${px + 44} ${foot + 2} Z`} fill={paint('rock')} />
        <path d={`M${px + 5} ${py - 3} C${px + 14} ${py + 10} ${px + 24} ${foot - 8} ${px + 44} ${foot + 2} H${px + 14} C${px + 16} ${py + 24} ${px + 10} ${py + 10} ${px + 1} ${py - 5} Q${px + 3} ${py - 5.4} ${px + 5} ${py - 3} Z`} fill="#4F4A97" opacity="0.32" />
        <path d={`M${px - 13.5} ${py + 9} C${px - 9} ${py + 3} ${px - 7} ${py} ${px - 5} ${py - 3} Q${px} ${py - 9} ${px + 5} ${py - 3} C${px + 7} ${py} ${px + 10} ${py + 4} ${px + 14} ${py + 10} q-3.4 3.6 -6 0 q-3 5 -6.4 0.6 q-3.4 5.4 -7 0 q-3.6 3 -8.1 -1.6 Z`} fill={paint('snow')} />
        <Shine x={px - 4} y={py + 0.4} rx={2.6} turn={-55} />
        {/* Hills behind the houses. */}
        <ellipse cx={isWide ? 104 : 66} cy={foot + 4} rx="36" ry="17" fill="#A5DB8B" />
        <ellipse cx={places.flowers[0]} cy={foot + 4} rx={isWide ? 28 : 24} ry={foot + 4 - places.flowers[1] - 4.5} fill={paint('leaf')} />
        <Tree x={places.flowers[0] - 14} y={places.flowers[1] + 9.5} size={0.8} />
        <Tree x={isWide ? 98 : 76} y={foot - 9} size={0.75} color="turquoise" />
      </Layer>
      <Sea surface={isWide ? 62 : 86} shore={isWide ? 50 : 34} />
      <Layer>
        {isWide ? (
          <Ground path={`M26 ${bottom + 2} C30 72 36 64 47 60 C58 57 70 59 86 59 C110 59 ${right} 60 ${right + 4} 59 V${bottom + 2} Z`} top={59} bottom={bottom} right={right} from={44} />
        ) : (
          <>
            <path d={`M18 ${bottom} C22 84 20 66 34 62 C44 60 60 62 ${right + 4} 62 V${bottom} Z`} fill={wash('leaf')} />
            <path d="M27 71 q3 -5 9 -6 M94 74 q-6 -2 -12 -1" stroke="#fff" strokeWidth="1.6" opacity="0.25" fill="none" strokeLinecap="round" />
            <Tree x={30} y={78} size={0.9} />
            <Tree x={97} y={96} size={1} color="turquoise" />
            <Ground path={`M12 ${bottom + 2} C16 104 22 99 32 98 C44 96.5 70 98 ${right + 4} 98 V${bottom + 2} Z`} top={98} bottom={bottom} right={right} from={26} />
          </>
        )}
        <Pipe points={places.pipes.pump} />
        <Pipe points={places.pipes.shower} />
        <Pipe points={places.pipes.drain} isUsed />
        <Pipe points={places.pipes.back} />
      </Layer>
    </>
  );
}

/** Grass above, and a cut through the earth below, where the pipes are. */
function Ground({ path, top, bottom, right, from }: { path: string; top: number; bottom: number; right: number; from: number }) {
  const stones = Array.from({ length: Math.ceil((right - from) / 11) }, (_, i) => [from + 6 + i * 11 + ((i * 7) % 5), top + 9 + ((i * 13) % 3) * 7.5] as const);
  return (
    <>
      <path d={path} fill={wash('soil')} />
      <g fill="#E9B98A" opacity="0.5">
        {stones.filter(([, y]) => y < bottom).map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={1.4 + (i % 3) * 0.4} ry="1" />
        ))}
      </g>
      <clipPath id="lab-ground">
        <path d={path} />
      </clipPath>
      <g clipPath="url(#lab-ground)">
        <path d={`M${from - 20} ${top + 22} C${from - 8} ${top + 9} ${from} ${top + 4.5} ${from + 12} ${top + 4.4} ${waves(from + 12, right + 6, 0, 9, 1.6).replace(/^M[-\d.]+ [-\d.]+/, '')} V${top - 8} H${from - 20} Z`} fill={wash('leaf')} />
        {/* Sand where the land meets the sea. */}
        <path d={`M${from - 22} ${top + 30} C${from - 12} ${top + 10} ${from - 6} ${top + 3} ${from + 3} ${top - 1} L${from + 2} ${top - 4} H${from - 26} Z`} fill={paint('wood')} />
      </g>
    </>
  );
}

const Pipe = ({ points, isUsed = false }: { points: Point[]; isUsed?: boolean }) => {
  const line = bend(points);
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={line} stroke="#5B4470" strokeWidth="5" opacity="0.35" transform="translate(0.5 0.8)" />
      <path d={line} stroke={isUsed ? '#C98A4B' : '#8593C4'} strokeWidth="4.6" />
      <path d={line} stroke={isUsed ? '#FFD9A8' : '#EDF3FF'} strokeWidth="3.4" />
      <path d={line} stroke={isUsed ? '#B99B62' : '#8FD0F2'} strokeWidth="2.1" />
      <path d={arrowOn(points)} stroke="#fff" strokeWidth="1" />
    </g>
  );
};

/** Which way the water flows: a small arrow in the middle of the longest piece of pipe. */
function arrowOn(points: Point[]): string {
  const pieces = points.slice(1).map((to, i) => ({ from: points[i], to, length: Math.hypot(to[0] - points[i][0], to[1] - points[i][1]) }));
  const { from, to, length } = pieces.reduce((longest, one) => (one.length > longest.length ? one : longest));
  const [dx, dy] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  return [-3.4, 0, 3.4]
    .map((shift) => {
      const [x, y] = [(from[0] + to[0]) / 2 + dx * shift, (from[1] + to[1]) / 2 + dy * shift];
      return `M${x - dx * 0.8 - dy * 0.85} ${y - dy * 0.8 + dx * 0.85} L${x + dx * 0.4} ${y + dy * 0.4} L${x - dx * 0.8 + dy * 0.85} ${y - dy * 0.8 - dx * 0.85}`;
    })
    .join('');
}

/** Waves that sway a little. */
function Sea({ surface, shore }: { surface: number; shore: number }) {
  const { view } = useRoom();
  const bottom = view.top + view.height + 2;
  const wave = (y: number, shift: number) => `${waves(view.left - 8 + shift, shore + 6, y, 10, 2)} V${bottom} H${view.left - 8} Z`;
  return (
    <>
      <Layer className="lab-idle lab-sway">
        <path d={wave(surface, 3)} fill="#7FD4F6" />
      </Layer>
      <Layer className="lab-idle lab-sway lab-back">
        <path d={wave(surface + 3, 0)} fill={wash('water')} />
        <g stroke="#D5F5FF" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.7">
          <path d={`M${shore - 38} ${surface + 9} q2.5 -1.6 5 0 M${shore - 25} ${surface + 14} q2.5 -1.6 5 0 M${shore - 45} ${surface + 17} q2 -1.4 4 0`} />
        </g>
      </Layer>
    </>
  );
}

/** Water in a bed: the bed is always there, the water comes and goes. */
export function RiverAndLake({ places, isFull }: { places: WaterPlaces; isFull: boolean }) {
  const [x, y] = places.lake;
  const line = stream(places.river);
  return (
    <>
      <Layer>
          <path d={line} fill="none" stroke="#6B65B4" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
          <path d={line} fill="none" stroke="#D9C6E8" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx={x} cy={y + 0.6} rx="13.6" ry="5.4" fill="#2E9E5B" />
          <ellipse cx={x} cy={y} rx="12.6" ry="4.6" fill={paint('wood')} />
          <ellipse cx={x + 1} cy={y + 1} rx="8" ry="2.6" fill="#C98A4B" opacity="0.4" />
      </Layer>
      <Layer className={isFull ? 'lab-fade lab-shown' : 'lab-fade'}>
        <path d={line} fill="none" stroke="#1F9FE0" strokeWidth="4.2" strokeLinecap="round" />
        <path d={line} fill="none" stroke="#A6EBFF" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="4 5" />
        <ellipse cx={x} cy={y} rx="12.2" ry="4.3" fill={paint('water')} />
        <path d={`M${x - 7} ${y - 1} q2 -1.4 4 0 M${x + 2} ${y + 1.6} q2 -1.4 4 0`} stroke="#E2FAFF" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </Layer>
    </>
  );
}
