// Where everything stands in the journey of water, and which way the drop takes from place to place.
import type { DropPlace } from './water.ts';
import type { Point } from './screen.ts';

export interface WaterPlaces {
  sun: Point;
  wind: Point;
  clouds: Record<'cloud-sea' | 'cloud-field' | 'cloud-peak', Point>;
  flowers: Point;
  tower: Point;
  house: Point;
  works: Point;
  lake: Point;
  /** Where the sea is warmed, and where the clean water comes back. */
  sea: Point;
  peak: Point;
  /** From the snow down to the lake. */
  river: Point[];
  /** Lake to pump, tower to shower, shower to works, works to sea. */
  pipes: Record<'pump' | 'shower' | 'drain' | 'back', Point[]>;
}

export const WIDE_WATER: WaterPlaces = {
  sun: [15, 14], wind: [15, 39],
  clouds: { 'cloud-sea': [40, 17], 'cloud-field': [70, 15], 'cloud-peak': [121, 17] },
  flowers: [70, 38], tower: [112, 44.5], house: [87, 45], works: [56, 51], lake: [134, 60], sea: [24, 68], peak: [147, 13],
  river: [[143, 26], [138, 36], [139, 45], [134, 58]],
  pipes: {
    pump: [[134, 64], [134, 74], [115, 74], [115, 58]],
    shower: [[109, 58], [109, 78], [95, 78], [95, 58]],
    drain: [[84, 58], [84, 76], [59, 76], [59, 58]],
    back: [[52, 58], [52, 73], [31, 73]],
  },
};
export const TALL_WATER: WaterPlaces = {
  sun: [13, 13], wind: [11, 40],
  clouds: { 'cloud-sea': [36, 23], 'cloud-field': [50, 13], 'cloud-peak': [73, 17] },
  flowers: [38, 47], tower: [62, 47.5], house: [77, 84], works: [44, 90], lake: [86, 63], sea: [11, 97], peak: [92, 14],
  river: [[90, 28], [86, 38], [89, 48], [86, 61]],
  pipes: {
    pump: [[84, 67], [84, 73], [65, 73], [65, 61]],
    shower: [[59, 61], [59, 78], [86, 78]],
    drain: [[73, 97], [73, 106], [47, 106], [47, 97]],
    back: [[40, 97], [40, 104], [21, 104]],
  },
};

/** Where the drop stays. */
export function restOf(drop: DropPlace, places: WaterPlaces): Point {
  const { clouds, flowers, lake, peak, pipes, sea, tower } = places;
  switch (drop) {
    case 'sea': return sea;
    case 'cloud-sea': case 'cloud-field': case 'cloud-peak': return clouds[drop];
    case 'snow': return [peak[0] - 3, peak[1] + 5];
    case 'field': return [flowers[0] + 1, flowers[1] + 8];
    case 'lake': return [lake[0], lake[1] - 1.5];
    case 'tower': return [tower[0], tower[1] - 8];
    default: return pipes.drain[2];
  }
}

/** The whole way of the drop, beginning and end included. */
export function wayOf(from: DropPlace, to: DropPlace, places: WaterPlaces): Point[] {
  const { clouds, pipes, river, tower } = places;
  const middle: Point[] =
    from === 'sea' && to === 'cloud-sea' ? [[places.sea[0], places.sea[1] - 6]]
    : from === 'cloud-peak' && to === 'lake' ? [[clouds['cloud-peak'][0] + 12, river[0][1]], ...river]
    : from === 'snow' && to === 'lake' ? river
    : from === 'lake' && to === 'tower' ? [...pipes.pump, [pipes.pump.at(-1)![0], tower[1]]]
    : from === 'tower' && to === 'drain' ? [...pipes.shower, ...pipes.drain.slice(0, 2)]
    : from === 'drain' && to === 'sea' ? [pipes.drain.at(-1)!, ...pipes.back]
    : [];
  return [restOf(from, places), ...middle, restOf(to, places)];
}
