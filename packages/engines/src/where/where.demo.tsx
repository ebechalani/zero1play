import { Drawing, Img } from '@zero1/art';
import { StageHarness, createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { CORE_RESOURCES, toResource } from '@zero1/content/resources/index.ts';
import { zCatalog, type FileRef } from '@zero1/core';
import { handSvg } from './hands.ts';
import { layoutOf, spotAt } from './layout.ts';
import { where } from './logic.ts';
import { Mini } from './Mini.tsx';
import { MARK_IDS, PAIRS, placesOf, type World } from './places.ts';
import { boxStyle, frameOf, SceneView } from './SceneView.tsx';
import { view } from './view.ts';
import './where.css';

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return name.startsWith('sounds/') ? undefined : demoFile(`/art/${name}.svg`);
  }
}
const ITEMS = ['cat', 'dog', 'rabbit', 'hen', 'chick', 'duck'];
const TOYS = ['ball', 'teddy-bear', 'book', 'hat', 'shoe', 'cup', 'drum', 'umbrella', 'scissors', 'pencil'];
const library = createDemoLibrary(
  CORE_RESOURCES.filter(({ id }) => ITEMS.includes(id) || TOYS.includes(id) || id.startsWith('bg-')).map((seed) => toResource(seed, new ArtFiles(), '2026-01-01T00:00:00.000Z')),
  { catalog: zCatalog.parse(CATALOG) },
);

export const Game = () => <StageHarness view={view} logic={where} resources={library} config={{ items: ITEMS }} />;
export const Put = () => <StageHarness view={view} logic={where} resources={library} config={{ mode: 'put', items: TOYS }} />;
export const Hands = () => <StageHarness view={view} logic={where} resources={library} config={{ mode: 'hands' }} />;

/* ---------- Everything at a glance, to look at the drawings ---------- */

const query = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const THINGS = ['cat', 'ball', 'rabbit', 'teddy-bear', 'hen', 'duck', 'dog'];
const alone = (id: World['marks'][number]): World => ({ marks: [id], person: null, flip: query.has('flip'), tint: MARK_IDS.indexOf(id) % 4 });

function Shown({ world, width = 380, height = 300 }: { world: World; width?: number; height?: number }) {
  const layout = layoutOf(world);
  const frame = frameOf(layout, width, height);
  return (
    <div style={{ width, height, borderRadius: 24, overflow: 'hidden' }}>
      <SceneView world={world} layout={layout} frame={frame}>
        {placesOf(world).map((place, i) => {
          const { box, layer, hit } = spotAt(layout, place);
          return (
            <span key={place}>
              <Img alt="" src={`/art/objects/${THINGS[i % THINGS.length]}.svg`} style={{ position: 'absolute', ...boxStyle(frame, box, layer) }} />
              {query.has('hits') && <i style={{ position: 'absolute', outline: '2px solid red', ...boxStyle(frame, hit, 9) }}>{place}</i>}
            </span>
          );
        })}
      </SceneView>
    </div>
  );
}

export const Marks = () => <main className="flex flex-wrap gap-3 p-3">{MARK_IDS.map((id) => <Shown key={id} world={alone(id)} />)}</main>;
export const Pairs = () => (
  <main className="flex flex-wrap gap-3 p-3">
    {PAIRS.filter((_, i) => i % 4 === 1).slice(0, 9).map(([a, b]) => <Shown key={`${a}${b}`} world={{ marks: [a, b], person: null, flip: false, tint: 1 }} width={440} height={240} />)}
  </main>
);
export const People = () => (
  <main className="flex flex-wrap gap-3 p-3">
    {(['robot', 'child', 'bear'] as const).flatMap((id) => (['front', 'back'] as const).map((seen) => <Shown key={`${id}${seen}`} world={{ marks: [], person: { id, seen }, flip: false, tint: 0 }} width={300} height={240} />))}
    {(['table', 'box', 'cupboard', 'chair'] as const).map((id) => <Shown key={id} world={{ marks: [id, id], person: { id: 'robot', seen: 'front' }, flip: false, tint: 2 }} width={420} height={240} />)}
  </main>
);
export const Minis = () => (
  <main className="flex flex-wrap gap-2 p-3">
    {[...MARK_IDS.map(alone), { marks: ['table', 'box'], person: null, flip: false, tint: 0 } as World, { marks: [], person: { id: 'robot', seen: 'front' }, flip: false, tint: 0 } as World, { marks: ['table', 'table'], person: { id: 'child', seen: 'front' }, flip: false, tint: 0 } as World].flatMap((world) =>
      placesOf(world).map((place) => <figure key={`${world.marks.join()}${place}`}><Mini world={world} place={place} width={110} height={92} /><small>{world.marks[0] ?? 'me'} {place}</small></figure>),
    )}
  </main>
);
export const HandDrawings = () => (
  <main className="flex flex-wrap gap-2 p-3">
    {[0, 60, 180].flatMap((turn, skin) => (['left', 'right'] as const).flatMap((side) => (['back', 'front'] as const).map((seen) => <figure key={`${turn}${side}${seen}`}><Drawing svg={handSvg({ side, seen, turn, skin })} style={{ width: 270 }} /><small>{side} {seen}</small></figure>)))}
  </main>
);
