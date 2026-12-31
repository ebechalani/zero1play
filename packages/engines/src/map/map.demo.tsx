import { StageHarness } from '@zero1/engine-sdk/harness.ts';
import { map } from './logic.ts';
import { outlineOf } from './maps.ts';
import { view } from './view.ts';

export const Game = () => <StageHarness view={view} logic={map} config={{}} />;

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const TINTS = ['#FFB35C', '#7BD389', '#FF8FA3', '#B79CFF', '#FFE066', '#5CC8D7', '#eeb'];
/** All outlines, to look at the work of tools/make-outlines.mjs. */
export const Outlines = () => (
  <main className="flex flex-wrap gap-2 p-2" dir="ltr">
    {(query.get('maps') ?? 'mediterranean,arab,europe,africa,asia,north-america,south-america,world,continents,lebanon').split(',').map((id) => {
      const shapes = outlineOf(id);
      return (
        <svg key={id} viewBox={`0 0 ${shapes.width} ${shapes.height}`} style={{ height: Number(query.get('high') ?? 380), background: '#8FD3F5' }}>
          <path d={shapes.rest} fill="#F3E3C3" />
          {shapes.lands.map((land) => <path key={land.id} d={land.path} fill={TINTS[land.tint]} />)}
          <path d={shapes.borders} fill="none" stroke="#fff" strokeWidth={5} />
          {shapes.lands.map(({ id, spot }) => <g key={id}><circle cx={spot.x} cy={spot.y} r={Math.max(4, spot.r)} fill="#0003" /><text x={spot.x} y={spot.y} fontSize={34} textAnchor="middle">{id}</text></g>)}
        </svg>
      );
    })}
  </main>
);
