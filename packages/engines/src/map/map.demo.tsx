import { StageHarness, createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { CORE_RESOURCES, toResource } from '@zero1/content/resources/index.ts';
import { zCatalog, type FileRef } from '@zero1/core';
import { WONDERS } from './countries.ts';
import { Guest } from './guests.tsx';
import { Habitat } from './habitats.tsx';
import { GUESTS, HABITATS, homesOf } from './homes.ts';
import { map } from './logic.ts';
import { outlineOf } from './maps.ts';
import { view } from './view.ts';
import { Wonder } from './wonders.tsx';

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return name.startsWith('sounds/') ? undefined : demoFile(`/art/${name}.svg`);
  }
}
const resources = CORE_RESOURCES.filter(({ id, kind }) => kind === 'animal' || id.startsWith('bg-')).map((seed) => toResource(seed, new ArtFiles(), '2026-01-01T00:00:00.000Z'));
const library = createDemoLibrary(resources, { catalog: zCatalog.parse(CATALOG) });
const items = resources.filter((one) => one.kind === 'animal' && homesOf(one, 'habitat').length > 0).map(({ id }) => id);

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
/** Add `&region=europe` or `&task=find` to the address. */
const wishes = Object.fromEntries(['region', 'task'].flatMap((name) => (query.has(name) ? [[name, query.get(name)]] : [])));

export const Game = () => <StageHarness view={view} logic={map} resources={library} config={{ topic: 'continents', ...wishes }} />;
export const Countries = () => <StageHarness view={view} logic={map} resources={library} config={{ topic: 'countries', ...wishes }} />;
export const Lebanon = () => <StageHarness view={view} logic={map} resources={library} config={{ topic: 'lebanon', ...wishes }} />;
export const Animals = () => <StageHarness view={view} logic={map} resources={library} config={{ topic: 'animals', items }} />;
export const Buildings = () => <StageHarness view={view} logic={map} resources={library} config={{ topic: 'buildings' }} />;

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

/** All drawings at once. */
export const Drawings = () => (
  <main className="flex flex-wrap gap-3 p-3" style={{ background: '#CDEBFA' }}>
    {Object.keys(WONDERS).map((id) => <Wonder key={id} id={id} style={{ width: 230 }} />)}
    {Object.keys(GUESTS).map((id) => <Guest key={id} id={id} style={{ width: 230 }} />)}
    {HABITATS.map((id) => <Habitat key={id} id={id} style={{ width: 190 }} />)}
  </main>
);
