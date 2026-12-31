// The sky behind the game: a sun, a land far below and three layers of clouds. The nearer a layer, the faster it goes by.
import type { CSSProperties, ReactNode } from 'react';
import type { Size } from '@zero1/engine-sdk';
import { Ground, type Land } from './Lands.tsx';

/** Every layer is this many times as wide as it is high, and then repeats. */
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

const Near = () => (
  <>
    <circle cx="6" cy="103" r="9" /><circle cx="20" cy="105" r="11" /><circle cx="35" cy="106" r="8" />
    <circle cx="82" cy="107" r="10" /><circle cx="96" cy="104" r="11" /><circle cx="111" cy="106" r="9" />
    <circle cx="160" cy="106" r="9" /><circle cx="173" cy="105" r="10" />
  </>
);

/** Only at night. */
const STARS = [[8, 20], [31, 12], [47, 34], [66, 18], [88, 28], [104, 10], [117, 42], [139, 16], [151, 33], [171, 22], [190, 12], [196, 40]];

/** Seconds in which a layer goes by. */
const LAYERS = { far: 110, land: 80, middle: 60, near: 34 };

interface LayerProps {
  name: keyof typeof LAYERS;
  width: number;
  height: number;
  speed: number;
  children: ReactNode;
}

function Layer({ name, width, height, speed, children }: LayerProps) {
  const tile = height * TILE;
  const copies = Math.ceil(width / tile) + 1;
  const style = { width: copies * tile, height, animationDuration: `${LAYERS[name] / speed}s`, '--tile': `${-tile}px` } as CSSProperties;
  return (
    <div className="fl-layer" data-layer={name} style={style}>
      {Array.from({ length: copies }, (_, i) => <svg key={i} viewBox="0 0 200 100" style={{ width: tile }}>{children}</svg>)}
    </div>
  );
}

export function Backdrop({ size: { width, height }, land, sunTop, speed }: { size: Size; land: Land; sunTop: number; speed: number }) {
  // On an upright phone the land stays low, below the clouds with signs.
  const low = Math.min(width, height);
  const sun = low * 0.14;
  // In the evening it goes down behind the mountains.
  const place = land === 'mountains' ? { left: '46%', top: height - low * 0.4 } : { left: '4%', top: sunTop };
  return (
    <div className="fl-backdrop" aria-hidden="true">
      <i className="fl-sun" style={{ ...place, width: sun, height: sun }} />
      <svg className="fl-stars" viewBox="0 0 200 100" preserveAspectRatio="xMidYMin slice">
        {STARS.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={0.35 + (i % 3) * 0.2} />)}
      </svg>
      <Layer name="far" width={width} height={height} speed={speed}>{FAR.map((puffs) => <Soft key={puffs.x} {...puffs} />)}</Layer>
      <Layer name="land" width={width} height={low} speed={speed}><Ground land={land} /></Layer>
      <Layer name="middle" width={width} height={height} speed={speed}>{MIDDLE.map((puffs) => <Soft key={puffs.x} {...puffs} />)}</Layer>
      <Layer name="near" width={width} height={low} speed={speed}><Near /></Layer>
    </div>
  );
}
