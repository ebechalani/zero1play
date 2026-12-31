// The sky behind the game: a sun, hills far below and three layers of clouds. The nearer a layer, the faster it goes by.
import type { Size } from '@zero1/engine-sdk';

/** Every layer is this many times as wide as the sky is high, and then repeats. */
const TILE = 2;

interface Puffs {
  x: number;
  y: number;
  size: number;
}
const FAR: Puffs[] = [{ x: 14, y: 30, size: 0.5 }, { x: 74, y: 52, size: 0.38 }, { x: 122, y: 24, size: 0.44 }, { x: 170, y: 46, size: 0.52 }];
const MIDDLE: Puffs[] = [{ x: 40, y: 66, size: 0.9 }, { x: 112, y: 38, size: 0.72 }, { x: 158, y: 72, size: 0.86 }];

/** A cloud without any detail, so that nobody takes it for one to fly to. */
const Soft = ({ x, y, size }: Puffs) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x="-20" y="-6" width="40" height="12" rx="6" />
    <circle cx="-8" cy="-6" r="8" />
    <circle cx="5" cy="-9" r="10.5" />
    <circle cx="14" cy="-3" r="6" />
  </g>
);

const Tree = ({ x, y, size = 1 }: { x: number; y: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <rect x="-0.8" y="-4" width="1.6" height="5" rx="0.8" className="fl-trunk" />
    <circle cy="-6" r="3.4" className="fl-leaves" />
    <circle cx="-1.1" cy="-7.2" r="1.3" fill="#fff" opacity="0.35" />
  </g>
);

const Hills = () => (
  <>
    <path className="fl-hill-far" d="M0 92C18 80 34 82 50 89s34 6 50-3 34-8 52 1 34 7 48 5v10H0Z" />
    <path className="fl-hill" d="M0 95c22-9 40-6 60-1s40 3 62-3 50-4 78 4v6H0Z" />
    <Tree x={20} y={93} />
    <Tree x={27} y={92} size={0.7} />
    <Tree x={106} y={94} size={0.85} />
    <Tree x={142} y={92} size={1.05} />
    <Tree x={149} y={92} size={0.65} />
    <Tree x={186} y={94} size={0.8} />
  </>
);

const Near = () => (
  <>
    <circle cx="6" cy="103" r="9" /><circle cx="20" cy="105" r="11" /><circle cx="35" cy="106" r="8" />
    <circle cx="82" cy="107" r="10" /><circle cx="96" cy="104" r="11" /><circle cx="111" cy="106" r="9" />
    <circle cx="160" cy="106" r="9" /><circle cx="173" cy="105" r="10" />
  </>
);

/** Only at night. */
const STARS = [[8, 20], [31, 12], [47, 34], [66, 18], [88, 28], [104, 10], [117, 42], [139, 16], [151, 33], [171, 22], [190, 12], [196, 40]];

const LAYERS = [
  { name: 'far', seconds: 110, content: FAR.map((puffs) => <Soft key={puffs.x} {...puffs} />) },
  { name: 'hills', seconds: 80, content: <Hills /> },
  { name: 'middle', seconds: 60, content: MIDDLE.map((puffs) => <Soft key={puffs.x} {...puffs} />) },
  { name: 'near', seconds: 34, content: <Near /> },
];

export function Backdrop({ size: { width, height }, sunTop, speed }: { size: Size; sunTop: number; speed: number }) {
  const tile = height * TILE;
  const copies = Math.ceil(width / tile) + 1;
  return (
    <div className="fl-backdrop" aria-hidden="true">
      <i className="fl-sun" style={{ top: sunTop }} />
      <svg className="fl-stars" viewBox="0 0 200 100" preserveAspectRatio="xMidYMin slice">
        {STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={0.35 + (i % 3) * 0.2} />)}
      </svg>
      {LAYERS.map(({ name, seconds, content }) => (
        <div key={name} className="fl-layer" data-layer={name} style={{ width: copies * tile, animationDuration: `${seconds / speed}s`, '--tile': `${-tile}px` } as React.CSSProperties}>
          {Array.from({ length: copies }, (_, i) => <svg key={i} viewBox="0 0 200 100" style={{ width: tile }}>{content}</svg>)}
        </div>
      ))}
    </div>
  );
}
