import type { CSSProperties, ReactNode } from 'react';
import { LANDS, MAP } from '@zero1/engines/discover/earth.ts';
import { Instrument } from '@zero1/engines/discover/Instrument.tsx';
import { Planet } from '@zero1/engines/discover/Planet.tsx';
import { COLOURS, type ColourId, type InstrumentId, type SkyId } from '@zero1/engines/discover/pools.ts';
import { Sign } from '@zero1/engines/discover/Sign.tsx';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

interface Box {
  /** The middle, in the drawing of 120 x 80. */
  x: number;
  y: number;
  size: number;
}

/** A picture of the library in front of the drawing. It keeps its place when the edges are cut off. */
const At = ({ x, y, size, children }: Box & { children: ReactNode }) => {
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

/** One of the drawings of the game inside this drawing. */
const Inset = ({ x, y, size, children }: Box & { children: ReactNode }) => (
  <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 100 100">
    {children}
  </svg>
);

/* ---------- Pictures on their stands ---------- */

const STANDS: Box[] = [{ x: 26, y: 47, size: 29 }, { x: 94, y: 47, size: 29 }, { x: 60, y: 45, size: 42 }];

const Visit = ({ pictures, show }: CoverProps) => (
  <>
    <Scene>
      {STANDS.map(({ x, y, size }) => (
        <g key={x}>
          <ellipse cx={x} cy={y + size * 0.52} rx={size * 0.56} ry={size * 0.19} fill="#1E2A5A" opacity=".2" />
          <ellipse cx={x} cy={y + size * 0.48} rx={size * 0.55} ry={size * 0.18} fill="#A9B7E2" />
          <ellipse cx={x} cy={y + size * 0.42} rx={size * 0.55} ry={size * 0.18} fill="#FFF" />
        </g>
      ))}
    </Scene>
    {STANDS.map((box, i) => (
      <At key={box.x} {...box}>{show(pictures[(i + 1) % STANDS.length] ?? pictures[0])}</At>
    ))}
    <Scene>
      {/* It has something to say. */}
      <g transform="translate(83 17)">
        <path d="M-9 5C-20 5-20-10-9-10H9C20-10 20 5 9 5H-3L-11 11Z" fill="#1E2A5A" opacity=".18" transform="translate(0 1.4)" />
        <path d="M-9 5C-20 5-20-10-9-10H9C20-10 20 5 9 5H-3L-11 11Z" fill="#FFF" />
        {[-8, -4, 0, 4, 8].map((x, i) => <path key={x} d={`M${x} ${-2.5 - [1.5, 3.6, 2.2, 4, 1.5][i]}V${-2.5 + [1.5, 3.6, 2.2, 4, 1.5][i]}`} stroke="var(--color-blue)" strokeWidth="2.2" strokeLinecap="round" />)}
      </g>
    </Scene>
  </>
);

/* ---------- The solar system ---------- */

const BALLS: (Box & { id: SkyId })[] = [
  { id: 'mercury', x: 34, y: 21, size: 9 }, { id: 'venus', x: 39, y: 57, size: 14 }, { id: 'earth', x: 51, y: 25, size: 18 },
  { id: 'mars', x: 57, y: 60, size: 13 }, { id: 'jupiter', x: 75, y: 40, size: 28 }, { id: 'saturn', x: 97, y: 21, size: 30 }, { id: 'neptune', x: 98, y: 61, size: 17 },
];

const Sky = () => (
  <Scene>
    <rect width="120" height="80" fill="#29286F" />
    {[[24, 10], [66, 9], [84, 71], [45, 73], [111, 44], [70, 20], [28, 70]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 0.8 : 0.5} fill="#FFF" />)}
    {[36, 50, 64, 80, 104].map((r) => <circle key={r} cx="4" cy="40" r={r} fill="none" stroke="#AAB4FF" strokeOpacity=".4" strokeWidth=".7" strokeDasharray=".6 2.6" strokeLinecap="round" />)}
    <Inset x={6} y={40} size={58}><Planet id="sun" /></Inset>
    {BALLS.map(({ id, ...box }) => <Inset key={id} {...box}><Planet id={id} /></Inset>)}
  </Scene>
);

/* ---------- Music of the world ---------- */

const PLAYERS: (Box & { id: InstrumentId })[] = [{ id: 'banjo', x: 29, y: 28, size: 25 }, { id: 'pan-flute', x: 41, y: 58, size: 23 }, { id: 'djembe', x: 64, y: 40, size: 28 }, { id: 'taiko', x: 93, y: 30, size: 25 }, { id: 'didgeridoo', x: 90, y: 60, size: 22 }];

const World = () => (
  <Scene>
    <rect width="120" height="80" fill="#63C3F0" />
    <g transform={`translate(1 9) scale(${118 / MAP.width} ${(118 / MAP.width) * 1.15})`}>
      <path d={LANDS} transform="translate(0 9)" fill="#2E9E5B" />
      <path d={LANDS} fill="#7ED37A" />
    </g>
    {PLAYERS.map(({ id, x, y, size }) => (
      <g key={id}>
        <circle cx={x} cy={y + 2} r={size / 2} fill="#8C9FD6" />
        <circle cx={x} cy={y} r={size / 2} fill="#FFF" />
        <Inset x={x} y={y} size={size * 0.8}><Instrument id={id} /></Inset>
      </g>
    ))}
  </Scene>
);

/* ---------- The painted fence ---------- */

const PLANKS: (ColourId | null)[] = ['lavender', 'turquoise', 'coral', 'mustard', null];

const Fence = () => (
  <Scene>
    {[34, 62].map((y) => <rect key={y} x="0" y={y} width="120" height="6" rx="3" fill="#BD7A42" />)}
    {PLANKS.map((id, i) => (
      <g key={id ?? 'wood'} transform={`translate(${12 + i * 19.5} 9)`}>
        <path d="M0 10a9 9 0 0 1 18 0V62a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill={id ? COLOURS[id] : '#C98A4B'} transform="translate(0 2)" />
        <path d="M0 10a9 9 0 0 1 18 0V62a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill="#1E2A5A" opacity=".22" transform="translate(0 2)" />
        <path d="M0 10a9 9 0 0 1 18 0V62a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3Z" fill={id ? COLOURS[id] : '#F1C98F'} />
        <path d="M4 11c.4-3 2-4.6 4.5-5" fill="none" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" opacity=".7" />
        {id && (
          <>
            <circle cx="9" cy="33" r="7.5" fill="#FFF" />
            <svg x="3.5" y="27.5" width="11" height="11" viewBox="0 0 48 48"><Sign id={id} /></svg>
          </>
        )}
      </g>
    ))}
    {/* The brush that has the last board before it. */}
    <g transform="translate(97 44) rotate(28)">
      <rect x="-3" y="-2" width="6" height="30" rx="3" fill="#E4503F" />
      <rect x="-5" y="-8" width="10" height="8" rx="2" fill="#C9D3F0" />
      <path d="M-5-8H5C6-15 2-17 0-22-2-17-6-15-5-8Z" fill={COLOURS.emerald} />
    </g>
  </Scene>
);

/* ---------- The picture dictionary ---------- */

const Book = ({ pictures, show }: CoverProps) => (
  <>
    <Scene>
      <rect x="11" y="13" width="98" height="59" rx="6" fill="#1E2A5A" opacity=".2" />
      <rect x="11" y="10" width="98" height="59" rx="6" fill="#E4503F" />
      <path d="M15 14C32 9 50 11 60 17 70 11 88 9 105 14V64C88 60 70 61 60 67 50 61 32 60 15 64Z" fill="#FFFDF6" />
      <path d="M60 17C64 14 70 12.5 76 12V61C70 61.5 64 63 60 67Z" fill="#C9A77B" opacity=".25" />
      {[30, 40, 50].map((y, i) => <path key={y} d={`M71 ${y}H${[96, 90, 82][i]}`} stroke={i === 0 ? '#1E2A5A' : '#B9C5EC'} strokeWidth={i === 0 ? 5 : 3.5} strokeLinecap="round" />)}
    </Scene>
    <At x={37} y={38} size={36}>{show(pictures[0])}</At>
  </>
);

const COVERS: Record<string, (props: CoverProps) => ReactNode> = { planets: Sky, music: World, colours: Fence, words: Book };

function Cover(props: CoverProps) {
  const Picture = COVERS[props.config.topic] ?? Visit;
  return <Picture {...props} />;
}

export const cover: EngineCover = { icon: 'discover', Cover };
