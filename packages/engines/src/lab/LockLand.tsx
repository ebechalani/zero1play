// The hill, the walls and the bottom of the canal.
import { bend } from './WaterLand.tsx';
import { Face, paint, Puffs, Shine, Tree, wash } from './paint.tsx';
import type { LockPlaces } from './lockPlaces.ts';
import { Layer, useRoom } from './World.tsx';

export function LockLand({ places, chambers }: { places: LockPlaces; chambers: number }) {
  const { view, isWide } = useRoom();
  const [left, right] = [view.left - 2, view.left + view.width + 2];
  const bottom = view.top + view.height + 2;
  const { gates, surface, floor } = places;
  const [low, high] = [surface(0) - 5, surface(chambers) - 5];
  const last = gates.at(-1)!;
  /** The banks climb with the water. */
  const bank = `M${left} ${low} H${gates[0] - 14} C${gates[0] + 4} ${low} ${last - 26} ${high} ${last + 4} ${high} H${right} V${bottom} H${left} Z`;
  const steps = Array.from({ length: chambers + 1 }, (_, i) => i + 1);
  const bed = `M${left} ${floor(0)} H${gates[0]} ${steps.map((basin) => `V${floor(basin)} H${gates[basin] ?? right}`).join(' ')} V${bottom} H${left} Z`;
  return (
    <>
      <Layer>
        <rect x={left} y={view.top} width={right - left} height={view.height + 4} fill="url(#lab-sky)" />
        <circle cx={view.left + 15} cy={view.top + 13} r="12" fill="#fff" opacity="0.4" />
        <circle cx={view.left + 15} cy={view.top + 13} r="7.6" fill={paint('yellow')} />
        <Face x={view.left + 15} y={view.top + 13.6} />
        <Shine x={view.left + 12} y={view.top + 9} rx={1.8} />
        <g opacity="0.95">
          <g transform={`translate(${view.left + view.width * 0.36} ${view.top + 9}) scale(0.62)`}><Puffs fill="url(#lab-snow)" /></g>
          <g transform={`translate(${view.left + view.width * 0.8} ${view.top + 7}) scale(0.46)`}><Puffs fill="url(#lab-snow)" /></g>
        </g>
        <ellipse cx={gates[0] - 6} cy={low + 6} rx="34" ry={isWide ? 15 : 19} fill="#A9DDB0" />
        <ellipse cx={last + 8} cy={high + 8} rx="40" ry="15" fill="#A9DDB0" />
        <path d={bank} fill={wash('leaf')} />
        {gates[0] > 25 && <Windmill x={gates[0] - (isWide ? 36 : 23)} y={low + 1} />}
        <Tree x={gates[0] - (isWide ? 26 : 5)} y={low + 1} size={0.95} />
        {isWide && <Tree x={gates[0] - 9} y={low + 1} size={0.8} color="turquoise" />}
        <Cottage x={last + (isWide ? 34 : 18)} y={high + 1} size={isWide ? 1 : 0.8} />
        {isWide && <Tree x={last + 17} y={high + 1} size={0.85} />}
        {isWide && <Tree x={last + 50} y={high + 1} size={1} color="turquoise" />}
        {/* The walls behind the water. */}
        {steps.slice(0, -1).map((basin) => {
          const [from, to] = [gates[basin - 1], gates[basin]];
          const top = surface(basin) - 5;
          return (
            <g key={basin}>
              <rect x={from} y={top} width={to - from} height={floor(basin) - top + 2} fill={paint('stone')} />
              <Bricks from={from + 3} to={to - 3} top={top + 6} bottom={floor(basin)} />
              <rect x={from - 1} y={top - 1.6} width={to - from + 2} height="4" rx="2" fill={wash('snow')} />
            </g>
          );
        })}
        <rect x={left} y={low + 3} width={gates[0] - left} height={floor(0) - low + 2} fill={paint('stone')} />
        <rect x={last} y={high + 3} width={right - last} height={floor(chambers + 1) - high + 2} fill={paint('stone')} />
      </Layer>
      <Layer className="lab-bed">
        <path d={bed} fill={wash('rock')} />
        <path d={bed} fill="none" stroke="#DAD6FA" strokeWidth="1.6" opacity="0.7" />
        {steps.map((basin) => (
          <Bricks key={basin} from={gates[basin - 1] + 4} to={Math.min(gates[basin] ?? right, right)} top={floor(basin) + 4} bottom={bottom} isDark />
        ))}
        <Bricks from={left} to={gates[0]} top={floor(0) + 4} bottom={bottom} isDark />
        {gates.map((_, i) => {
          const line = bend(places.tunnel(i), 4);
          return (
            <g key={i} fill="none" strokeLinecap="butt">
              <path d={line} stroke="#3C3786" strokeWidth="6.4" />
              <path d={line} stroke="#5CC0EE" strokeWidth="4.2" />
              <path d={line} stroke="#B8ECFF" strokeWidth="1" opacity="0.6" transform="translate(-0.8 -0.6)" />
            </g>
          );
        })}
      </Layer>
    </>
  );
}

/** A few stones, not a whole wall of them: they only say what it is made of. */
function Bricks({ from, to, top, bottom, isDark = false }: { from: number; to: number; top: number; bottom: number; isDark?: boolean }) {
  const stones = [];
  for (let row = 0; top + row * 6 + 4 < bottom; row++) {
    for (let x = from + ((row * 11) % 17); x + 7 < to; x += 17) stones.push(<rect key={`${row} ${x}`} x={x} y={top + row * 6} width={6.4 + ((row + x) % 3)} height="3.4" rx="1.5" />);
  }
  return <g fill={isDark ? '#B4AEEA' : '#FFFFFF'} opacity={isDark ? 0.28 : 0.42}>{stones}</g>;
}

const Windmill = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-5 0 L-3.4 -15 H3.4 L5 0 Z" fill={paint('snow')} />
    <path d="M-4.4 -14 Q0 -22 4.4 -14 Q0 -12.6 -4.4 -14 Z" fill={paint('coral')} />
    <rect x="-1.4" y="-5" width="2.8" height="5" rx="1.4" fill={paint('blue')} />
    <g transform="translate(0 -14.6)">
      <g className="lab-idle lab-spin lab-mill">
        {[0, 90, 180, 270].map((turn) => (
          <path key={turn} d="M-0.4 -1 L-0.4 -10 Q1.6 -11 3 -10 L2.2 -2.4 Z" fill={paint('yellow')} transform={`rotate(${turn + 20})`} />
        ))}
      </g>
      <circle r="1.4" fill="#fff" />
    </g>
  </g>
);

const Cottage = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x="-7" y="-9" width="14" height="9.4" rx="2" fill={paint('wood')} />
    <path d="M-9 -7.6 Q-9 -9 -7.8 -9.8 L-1.4 -14.4 Q0 -15.2 1.4 -14.4 L7.8 -9.8 Q9 -9 9 -7.6 Z" fill={paint('turquoise')} />
    <rect x="-4.8" y="-6" width="3.6" height="3.6" rx="1.2" fill="#FFF3B8" />
    <rect x="0.6" y="-6.4" width="4" height="6.6" rx="1.8" fill={paint('coral')} />
  </g>
);
