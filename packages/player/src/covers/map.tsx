import type { ReactNode } from 'react';
import { Guest } from '@zero1/engines/map/guests.tsx';
import { Habitat } from '@zero1/engines/map/habitats.tsx';
import { shapesOf } from '@zero1/engines/map/outline.ts';
import { COVERS as MAPS } from '@zero1/engines/map/outlines/covers.ts';
import { paintOf } from '@zero1/engines/map/paints.ts';
import { VinylLand } from '@zero1/engines/map/VinylLand.tsx';
import { Wonder } from '@zero1/engines/map/wonders.tsx';
import { Scene, type CoverProps, type EngineCover } from './parts.tsx';

// The covers have small maps of their own. The real ones are only loaded by the game.
const shapes = new Map<string, ReturnType<typeof shapesOf>>();
const outlineOf = (map: string) => shapes.get(map) ?? shapes.set(map, shapesOf(MAPS[map])).get(map)!;

interface Spot {
  /** The middle, in the drawing of 120 x 80. */
  x: number;
  y: number;
  size: number;
  turn?: number;
}
/** A drawing of the game inside this drawing. */
const At = ({ x, y, size, turn = 0, children }: Spot & { children: ReactNode }) => (
  <g transform={`rotate(${turn} ${x} ${y})`}>
    <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 100 100">
      {children}
    </svg>
  </g>
);

const Sea = ({ deep = '#3E9FDC' }: { deep?: string }) => (
  <>
    <defs>
      <radialGradient id="map-cover-sea" cx="0.25" cy="0.1" r="1.1">
        <stop offset="0" stopColor="#BDEDFF" />
        <stop offset="0.5" stopColor="#74CBF5" />
        <stop offset="1" stopColor={deep} />
      </radialGradient>
    </defs>
    <rect width="120" height="80" fill="url(#map-cover-sea)" />
    {[[10, 16], [48, 9], [104, 20], [14, 66], [108, 62], [66, 72]].map(([x, y]) => <path key={x} d={`M${x} ${y}q2-2 4 0t4 0`} fill="none" stroke="#FFF" strokeWidth="1" strokeLinecap="round" opacity=".7" />)}
  </>
);

/** A map of the game, moved and scaled. */
const Ground = ({ map, x, y, scale, full = [] }: { map: string; x: number; y: number; scale: number; full?: string[] }) => {
  const { lands, rest, borders } = outlineOf(map);
  const all = rest + lands.map(({ path }) => path).join('');
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d={all} fill="none" stroke="#FFF" strokeOpacity=".35" strokeWidth={4 / scale} strokeLinejoin="round" />
      <path d={all} fill="#C39A5E" transform={`translate(0 ${1.3 / scale})`} />
      <path d={all} fill="#F9EACA" />
      <path d={borders} fill="none" stroke="#FFF" strokeWidth={0.6 / scale} />
      {lands.filter(({ id }) => full.includes(id)).map(({ id, path }) => <path key={id} d={path} fill="#FFFDF4" stroke="#C39A5E" strokeWidth={0.7 / scale} strokeDasharray={`${0.1 / scale} ${1.6 / scale}`} strokeLinecap="round" />)}
    </g>
  );
};
/** Pieces have their own shape, so they are drawn into a square. */
const Piece = ({ map, id, tint, ...spot }: Spot & { map: string; id: string; tint?: number }) => (
  <At {...spot}>
    <ellipse cx="54" cy="94" rx="34" ry="7" fill="#1E2A5A" opacity=".22" />
    <VinylLand land={outlineOf(map).land(id)} paint={paintOf(map, id, tint ?? outlineOf(map).land(id).tint)} />
  </At>
);

const Continents = () => (
  <Scene>
    <Sea />
    <Ground map="continents" x={-1} y={9} scale={0.244} full={['africa', 'asia']} />
    <Piece map="continents" id="africa" x={56} y={49} size={45} turn={-6} />
    <Piece map="continents" id="asia" x={91} y={27} size={49} turn={5} />
    <Piece map="continents" id="south-america" x={24} y={55} size={41} turn={-10} />
  </Scene>
);

const Countries = ({ region }: { region: string }) =>
  region === 'mediterranean' ? (
    <Scene>
      <Sea />
      <Ground map="mediterranean" x={-24} y={-8} scale={0.336} full={['it', 'eg', 'lb']} />
      <Piece map="mediterranean" id="it" x={44} y={33} size={44} turn={-6} />
      <Piece map="mediterranean" id="eg" x={76} y={62} size={31} turn={5} />
      <Piece map="mediterranean" id="lb" x={101} y={29} size={35} turn={8} />
    </Scene>
  ) : (
    <Scene>
      <Sea />
      <Ground map="world" x={-1} y={13} scale={0.244} full={['br', 'ca', 'in', 'au', 'eg']} />
      <Piece map="world" id="br" tint={1} x={37} y={54} size={34} turn={-7} />
      <Piece map="world" id="ca" x={28} y={22} size={36} turn={4} />
      <Piece map="world" id="in" x={78} y={40} size={27} turn={6} />
      <Piece map="world" id="au" tint={4} x={101} y={58} size={29} turn={-5} />
    </Scene>
  );

const Lebanon = () => (
  <Scene>
    <Sea />
    <g transform="translate(60 40) scale(1.2) translate(-60 -40)">
      <Ground map="lebanon" x={-3} y={-1} scale={0.234} full={['mount-lebanon', 'north', 'south', 'baalbek-hermel', 'beqaa', 'nabatieh', 'akkar', 'beirut']} />
    </g>
    <Piece map="lebanon" id="north" x={36} y={19} size={27} turn={-12} />
    <Piece map="lebanon" id="mount-lebanon" x={30} y={49} size={36} turn={-7} />
    <Piece map="lebanon" id="baalbek-hermel" x={91} y={27} size={42} turn={8} />
    <Piece map="lebanon" id="beqaa" x={84} y={61} size={29} turn={6} />
  </Scene>
);

const Animals = () => (
  <Scene>
    <Sea />
    <Ground map="continents" x={-1} y={9} scale={0.244} />
    <At x={29} y={33} size={39}><Habitat id="forest" /></At>
    <At x={66} y={52} size={41}><Habitat id="jungle" /></At>
    <At x={98} y={27} size={34}><Habitat id="arctic" /></At>
    <At x={40} y={51} size={32}><Guest id="panda" /></At>
    <At x={86} y={59} size={30}><Guest id="toucan" /></At>
    <At x={105} y={42} size={26}><Guest id="polar-bear" /></At>
  </Scene>
);

const STANDS: (Spot & { id: string; colour: string; edge: string })[] = [
  { id: 'eiffel', x: 56, y: 28, size: 41, colour: '#9D74F8', edge: '#47249E' }, { id: 'pyramids', x: 90, y: 32, size: 33, colour: '#FFC93C', edge: '#C9620F' },
  { id: 'baalbek', x: 72, y: 56, size: 33, colour: '#66C95B', edge: '#1B7256' }, { id: 'liberty', x: 24, y: 39, size: 47, colour: '#FF7A74', edge: '#B0304F' },
];
const Buildings = () => (
  <Scene>
    <Sea />
    <Ground map="world" x={-1} y={13} scale={0.244} />
    {STANDS.map(({ id, colour, edge, ...spot }) => (
      <g key={id}>
        <ellipse cx={spot.x} cy={spot.y + spot.size * 0.47 + 1.8} rx={spot.size * 0.5} ry={spot.size * 0.13} fill={edge} />
        <ellipse cx={spot.x} cy={spot.y + spot.size * 0.47} rx={spot.size * 0.5} ry={spot.size * 0.13} fill={colour} stroke="#FFF" strokeWidth=".8" />
        <At {...spot}><Wonder id={id} /></At>
      </g>
    ))}
  </Scene>
);

const COVERS: Record<string, (props: { region: string }) => ReactNode> = { countries: Countries, lebanon: Lebanon, animals: Animals, buildings: Buildings };

function Cover({ config }: CoverProps) {
  const Picture = COVERS[config.topic] ?? Continents;
  return <Picture region={config.region} />;
}

export const cover: EngineCover = { icon: 'map', Cover };
