import { useId, type CSSProperties, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { COIN, CROSS, FOOT, PICTURES } from '@zero1/engines/treasure/drawings.ts';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

/** Something in the drawing of 120 x 80, around a middle. It keeps its place when the edges are cut off. */
const At = ({ x, y, size, children }: { x: number; y: number; size: number; children: ReactNode }) => {
  const units = (value: number) => `${(value / 1.2).toFixed(2)}cqw`;
  const style: CSSProperties = {
    position: 'absolute',
    left: `calc(50% + ${units(x - 60 - size / 2)})`,
    top: `calc(50% + ${units(y - 40 - size / 2)})`,
    width: units(size),
    height: units(size),
  };
  return <span style={style}>{children}</span>;
};

/** A six-sided stone around its middle, 20 wide. The thick line makes its corners round. */
const HEX = 'M0 -9.2 8 -4.6V4.6L0 9.2-8 4.6V-4.6Z';
const VIOLET = ['#D9D2F2', '#A99BD6'];
/** Colour and side of a stone, and how many steps it is away. */
const STONES: { x: number; y: number; look?: [string, string]; count?: number }[] = [
  { x: 20, y: 21 }, { x: 42, y: 21, look: ['#3F8FF0', '#1B52B8'], count: 3 }, { x: 64, y: 21 }, { x: 86, y: 21, look: ['#FFA63D', '#CF6A1C'], count: 2 }, { x: 108, y: 21 },
  { x: 9, y: 40 }, { x: 31, y: 40 }, { x: 53, y: 40, look: ['#FFA63D', '#CF6A1C'], count: 2 }, { x: 75, y: 40, look: ['#FF6B4A', '#C23A3F'], count: 1 }, { x: 97, y: 40 }, { x: 119, y: 40 },
  { x: 20, y: 59 }, { x: 42, y: 59 }, { x: 64, y: 59 }, { x: 108, y: 59 },
];

const Feet = ({ x, y, scale, turn = 0, color = '#FFF' }: { x: number; y: number; scale: number; turn?: number; color?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`} fill={color}>
    <path d={FOOT} transform="translate(-20 6)" />
    <path d={FOOT} transform="translate(20 -8) scale(-1 1)" />
  </g>
);

/** Stones that tell how warm they are, and the treasure under the last one. */
const Warm = ({ pictures, show }: CoverProps) => (
  <>
    <Scene>
      {STONES.map(({ x, y, look: [color, side] = VIOLET, count }) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`} strokeWidth="4" strokeLinejoin="round">
          <path d={HEX} transform="translate(0 2)" fill={side} stroke={side} />
          <path d={HEX} fill={color} stroke={color} />
          {count ? (
            <>
              <path d={HEX} transform="scale(.72)" fill="#FFF" stroke="#FFF" opacity=".94" />
              {count === 1 && <Feet x={0} y={0} scale={0.12} color={side} />}
              {count === 2 && [-3.4, 3.4].map((at) => <Feet key={at} x={at} y={at / 2} scale={0.078} color={side} />)}
              {count === 3 && [[-3.6, 2.6], [0, -3], [3.6, 2.6]].map(([left, top]) => <Feet key={left} x={left} y={top} scale={0.062} color={side} />)}
            </>
          ) : (
            <path d="M-7 -4.4 -1.6 -7.6" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
          )}
        </g>
      ))}
      <ellipse cx="86" cy="63" rx="13" ry="9" fill="#B9793C" opacity=".55" />
      <ellipse cx="86" cy="61.5" rx="12.6" ry="8.6" fill="#E9B870" />
    </Scene>
    <At x={86} y={56} size={20}>{pictures[0] ? show(pictures[0]) : <Drawing svg={COIN} />}</At>
  </>
);

const PAPER_SQUARES = Array.from({ length: 15 }, (_, i) => ({ x: 22.5 + (i % 5) * 15.2, y: 15 + Math.floor(i / 5) * 15.2, isDark: i % 2 === 1 }));

/** The map between its two rolls. */
const Paper = ({ children }: { children?: ReactNode }) => {
  const id = useId();
  return (
    <Scene>
      <defs>
        <linearGradient id={`${id}roll`}>
          <stop offset="0" stopColor="#FFEFCB" />
          <stop offset=".5" stopColor="#F1CD93" />
          <stop offset="1" stopColor="#CF9A55" />
        </linearGradient>
        <linearGradient id={`${id}sea`} x2="1" y2="1">
          <stop offset="0" stopColor="#B4EEF2" />
          <stop offset="1" stopColor="#6CCBDD" />
        </linearGradient>
      </defs>
      <rect x="14" y="10" width="95" height="59" rx="3" fill="#1E2A5A" opacity=".2" />
      <rect x="13" y="7.5" width="94" height="59" fill={`url(#${id}sea)`} />
      <path d="M19 17C21 10 34 12.5 48 11S78 12 90 10.5 102 17 101 28 102.5 48 100 56 88 63.5 72 62.5 38 64.5 27 62.5 18 54 19 42 17 26 19 17Z" fill="#F9DCA5" stroke="#FFF" strokeOpacity=".75" strokeWidth="1.6" />
      <path d="M70 62.5C64 52 73 41 86 43S101 50 100 56 88 63.5 70 62.5Z" fill="#A9D977" />
      {PAPER_SQUARES.map(({ x, y, isDark }) => <rect key={`${x} ${y}`} x={x} y={y} width="13.6" height="13.6" rx="3" fill="#FFF" opacity={isDark ? 0.34 : 0.62} />)}
      {[9, 105].map((x) => <rect key={x} x={x} y="4.5" width="7" height="65" rx="3.5" fill={`url(#${id}roll)`} />)}
      {children}
    </Scene>
  );
};

/** A way on a map that ends at a cross, or the compass beside it. */
const Chart = ({ config }: CoverProps) => {
  const levels = Object.values((config.levels ?? {}) as Record<string, { signs?: string }>);
  const isCompass = levels.length > 0 && levels.every(({ signs }) => signs === 'compass');
  return (
    <>
      <Paper>
        <path d="M29.5 53V37.5H59.8V22H80" fill="none" stroke="#C0673A" strokeWidth="2.6" strokeLinecap="round" strokeDasharray=".1 5.2" />
      </Paper>
      <At x={29.5} y={48.5} size={21}><Drawing svg={PICTURES.palm} /></At>
      <At x={90} y={22} size={16}><Drawing svg={CROSS} /></At>
      {isCompass ? (
        <Scene>
          <g transform="translate(83 53)">
            <circle cy="2" r="17" fill="#1E2A5A" opacity=".2" />
            <circle cy="1.2" r="16" fill="#C98A4B" />
            <circle r="16" fill="#FFF3DC" />
            <circle r="9" fill="#FFE08A" opacity=".7" />
            {[0, 90, 180, 270].map((turn) => (
              <g key={turn} transform={`rotate(${turn})`}>
                <path d="M0-14 3 0H0Z" fill={turn ? '#1B46B8' : '#E0455A'} />
                <path d="M0-14-3 0H0Z" fill={turn ? '#5B8DF5' : '#FF7A7A'} />
              </g>
            ))}
            <circle r="1.8" fill="#FFF" />
          </g>
        </Scene>
      ) : (
        <At x={86} y={49} size={20}><Drawing svg={PICTURES.volcano} /></At>
      )}
    </>
  );
};

/** Two cards with arrows, and the footprints of whoever followed them. */
const Steps = ({ pictures, show }: CoverProps) => (
  <>
    <Paper>
      {[29.3, 44.5, 59.7].map((x) => <Feet key={x} x={x} y={52.4} scale={0.13} turn={90} color="#C9793F" />)}
      <Feet x={75} y={37} scale={0.13} color="#C9793F" />
    </Paper>
    <At x={74.9} y={21.5} size={18}>{pictures[0] ? show(pictures[0]) : <Drawing svg={COIN} />}</At>
    <Scene>
      {[{ x: 32, y: 26, turn: 90, count: 3 }, { x: 95, y: 50, turn: 0, count: 2 }].map(({ x, y, turn, count }) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect x={-count * 4 - 3} y="-7" width={count * 8 + 6} height="17" rx="5" fill="#1E2A5A" opacity=".18" />
          <rect x={-count * 4 - 3} y="-7.5" width={count * 8 + 6} height="16.5" rx="5" fill="#D99A55" />
          <rect x={-count * 4 - 3} y="-8.5" width={count * 8 + 6} height="16" rx="5" fill="#FFFBF2" />
          {Array.from({ length: count }, (_, i) => (
            <path key={i} d="M0 3.4V-3M-2.7-.6 0-3.4 2.7-.6" transform={`translate(${(i - (count - 1) / 2) * 8} -.5) rotate(${turn})`} fill="none" stroke="var(--color-blue)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>
      ))}
    </Scene>
  </>
);

const COVERS: Record<string, (props: CoverProps) => ReactNode> = { map: Chart, steps: Steps };

function Cover(props: CoverProps) {
  const Picture = COVERS[props.config.mode] ?? Warm;
  return <Picture {...props} />;
}

export const cover: EngineCover = { icon: 'treasure', Cover };
