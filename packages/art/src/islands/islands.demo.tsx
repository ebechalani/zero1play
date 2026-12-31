import type { CSSProperties, ReactNode } from 'react';
import { Drawing } from '../image.tsx';
import { ISLAND_IDS, type IslandId } from './index.ts';
import { Island } from './Island.tsx';
import { MAP_PROPS, mapPropSvg, type MapPropName } from './props.ts';

const SEA = 'radial-gradient(120% 90% at 30% 10%, #7FDDF7 0%, #45B9F0 45%, #2A93E0 100%)';

function Sea({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: SEA, minHeight: '100vh', padding: 24, ...style }}>{children}</div>;
}

/** All of them, as cards on the sea. */
export function Islands() {
  return (
    <Sea style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 340px)', gap: 16, alignContent: 'start' }}>
      {ISLAND_IDS.map((id) => (
        <Island key={id} id={id} />
      ))}
    </Sea>
  );
}

/** One island at 900 px. Choose it with ?id=logic-lab in the address. */
export function Big() {
  const wanted = new URLSearchParams(location.search).get('id');
  const id = ISLAND_IDS.find((one) => one === wanted) ?? ISLAND_IDS[0];
  return (
    <Sea>
      <div style={{ width: 900 }}>
        <Island id={id} />
      </div>
    </Sea>
  );
}

/** The size at which an island must still be recognised, open and locked. */
export function Small() {
  return (
    <Sea style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 200px)', gap: 20, alignContent: 'start' }}>
      {ISLAND_IDS.map((id) => (
        <Island key={id} id={id} />
      ))}
      {ISLAND_IDS.map((id) => (
        <Island key={id} id={id} locked />
      ))}
    </Sea>
  );
}

export function Props() {
  return (
    <Sea style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 200px)', gap: 24, alignItems: 'end', alignContent: 'start' }}>
      {MAP_PROPS.map((name) => (
        <Drawing key={name} svg={mapPropSvg(name)} style={{ width: '100%' }} />
      ))}
    </Sea>
  );
}

/** Left, top and width in px. */
const PLACES: [IslandId, number, number, number][] = [
  ['science-valley', 250, 14, 410],
  ['discovery-world', 850, 26, 410],
  ['code-planet', 1364, 18, 400],
  ['logic-lab', 1976, 60, 410],
  ['letter-forest', 10, 430, 400],
  ['number-kingdom', 490, 446, 390],
  ['computer-island', 960, 420, 430],
  ['game-garden', 1480, 450, 400],
  ['digital-heroes', 1970, 470, 410],
  ['creative-studio', 270, 878, 410],
  ['life-city', 850, 880, 420],
  ['robotics-factory', 1424, 884, 410],
  ['my-classroom', 1970, 900, 410],
];

/** A bridge from one shore to the other: x and y of both ends of the path. */
const BRIDGES: [number, number, number, number][] = [
  [364, 683, 528, 699],
  [842, 699, 993, 703],
  [1837, 703, 1996, 712],
  [640, 1146, 888, 1150],
  [1230, 1150, 1464, 1150],
  [1794, 1152, 2010, 1166],
];

const BETWEEN: [name: MapPropName, left: number, top: number, width: number][] = [
  ['sailboat', 720, 206, 116],
  ['boat', 1866, 790, 100],
  ['whale', 1250, 852, 150],
  ['buoy', 900, 470, 50],
  ['fish-jump', 430, 800, 84],
  ['treasure', 60, 900, 118],
  ['airship', 1196, 8, 168],
  ['balloon', 70, 70, 112],
  ['seagull', 690, 50, 84],
  ['seagull', 1398, 446, 76],
  ['compass', 60, 1120, 132],
  ['sun', 2240, 6, 150],
  ['cloud-b', 1740, 868, 120],
  ['cloud-c', 30, 330, 150],
  ['cloud-c', 1806, 420, 130],
  ['wave', 1290, 318, 56],
  ['wave', 424, 560, 50],
  ['wave', 1330, 1230, 54],
  ['wave', 1880, 1220, 50],
  ['wave', 700, 1230, 54],
];

/** A rough map, only to check that everything belongs together. The real one is a screen of the app. */
export function Archipelago() {
  const fixed: CSSProperties = { position: 'absolute', maxWidth: 'none' };
  return (
    <div style={{ position: 'relative', width: 2400, height: 1300, background: SEA, overflow: 'hidden' }}>
      {BRIDGES.map(([x0, y0, x1, y1]) => {
        /* The path of the picture runs from (44, 118) to (476, 118) in its box of 520 by 184. */
        const scale = Math.hypot(x1 - x0, y1 - y0) / 432;
        const turn = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        return (
          <Drawing
            key={x0}
            svg={mapPropSvg('bridge')}
            style={{ ...fixed, left: x0 - 44 * scale, top: y0 - 118 * scale, width: 520 * scale, transformOrigin: '8.46% 64.1%', rotate: `${turn}deg` }}
          />
        );
      })}
      {PLACES.map(([id, left, top, width]) => (
        <div key={id} style={{ position: 'absolute', left, top, width }}>
          <Island id={id} />
        </div>
      ))}
      {BETWEEN.map(([name, left, top, width]) => (
        <Drawing key={`${name}${left}`} svg={mapPropSvg(name)} style={{ ...fixed, left, top, width }} />
      ))}
    </div>
  );
}
