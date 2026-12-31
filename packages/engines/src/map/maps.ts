// All maps of this game. Only the stage and the worksheet need them.
import { shapesOf, type Land, type MapShapes, type Outline } from './outline.ts';
import { outline as africa } from './outlines/africa.ts';
import { outline as arab } from './outlines/arab.ts';
import { outline as asia } from './outlines/asia.ts';
import { outline as continents } from './outlines/continents.ts';
import { outline as europe } from './outlines/europe.ts';
import { outline as lebanon } from './outlines/lebanon.ts';
import { outline as mediterranean } from './outlines/mediterranean.ts';
import { outline as northAmerica } from './outlines/north-america.ts';
import { outline as southAmerica } from './outlines/south-america.ts';
import { outline as world } from './outlines/world.ts';

const OUTLINES: Record<string, Outline> = { africa, arab, asia, continents, europe, lebanon, mediterranean, 'north-america': northAmerica, 'south-america': southAmerica, world };
const known = new Map<string, MapShapes>();

/** Paths are made once, when a map is needed for the first time. */
export function outlineOf(id: string): MapShapes {
  let shapes = known.get(id);
  if (!shapes) known.set(id, (shapes = shapesOf(OUTLINES[id])));
  return shapes;
}

/** Closer maps, on which a small country has more corners. */
const CLOSER = ['mediterranean', 'arab', 'europe', 'africa', 'asia', 'north-america', 'south-america'];
/** Smaller than this on its map, a land gets the outline of a closer one when it is held. */
const SMALL = 130;
const portraits = new Map<string, Land>();
export function portraitOf(map: string, id: string): Land {
  const own = outlineOf(map).land(id);
  const sizeOf = ({ box }: Land) => Math.max(box.width, box.height);
  if (sizeOf(own) > SMALL || map === 'lebanon' || map === 'continents') return own;
  let best = portraits.get(id);
  if (!best) {
    best = CLOSER.flatMap((other) => outlineOf(other).land(id) ?? []).reduce((a, b) => (sizeOf(b) > sizeOf(a) ? b : a), own);
    portraits.set(id, best);
  }
  return best;
}
