/**
 * The drawings of the home screen: the land, and the places that lead somewhere.
 * This file has no React in it: scripts and tests can import it too. See HomePlace.tsx.
 */
import { draw } from '../kit.ts';
import { house } from './house.ts';
import { boat, cloud, flowers, hillLeft, hillRight, meadow, meadowTop, sea, sun, sunlight } from './landscape.ts';
import { parcel } from './parcel.ts';
import { play } from './play.ts';
import type { PlaceDrawing } from './tools.ts';
import { treasure } from './treasure.ts';
import { workshop } from './workshop.ts';

export { HOUSE_WINDOW } from './house.ts';

const LAND = { sunlight, sun, cloud, sea, boat, 'hill-left': hillLeft, 'hill-right': hillRight, 'meadow-top': meadowTop, meadow, flowers };
/** The layers of the land, from far to near. */
export type HomeLand = keyof typeof LAND;
export const HOME_LAND = Object.keys(LAND) as HomeLand[];

const PLACES = { play, workshop, treasure, parcel, house } satisfies Record<string, PlaceDrawing>;
export type HomePlaceId = keyof typeof PLACES;
export const HOME_PLACES = Object.keys(PLACES) as HomePlaceId[];

const land = new Map<HomeLand, string>();

/** One layer of the land around the home screen. */
export function homeLandSvg(id: HomeLand): string {
  let svg = land.get(id);
  if (!svg) {
    const { width, height, draw: content } = LAND[id];
    svg = draw(`home-${id}`, content, width, height);
    land.set(id, svg);
  }
  return svg;
}

/** A piece of a place. All measures are shares of the box of the place, from 0 to 1. */
export interface HomePiece {
  svg: string;
  /** What moves it in `home.css`. */
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** The point that stays still while it moves, as shares of the piece itself. */
  pivot: [x: number, y: number];
}

const places = new Map<HomePlaceId, { ratio: number; pieces: HomePiece[] }>();

/** A place as pieces to lay on top of each other, and how wide it is for its height. */
export function homePlace(id: HomePlaceId): { ratio: number; pieces: HomePiece[] } {
  let place = places.get(id);
  if (!place) {
    const { width, height, pieces }: PlaceDrawing = PLACES[id];
    place = {
      ratio: width / height,
      pieces: pieces.map(({ box: [x, y, w, h], name, pivot = [x + w / 2, y + h / 2], draw: content }, i) => ({
        svg: draw(`home-${id}-${i}`, (a) => a.group(`translate(${-x} ${-y})`, content), w, h),
        name,
        x: x / width,
        y: y / height,
        w: w / width,
        h: h / height,
        pivot: [(pivot[0] - x) / w, (pivot[1] - y) / h],
      })),
    };
    places.set(id, place);
  }
  return place;
}
