// Where the machines and the houses of the small town stand, and how the cables run.
import type { Point } from './screen.ts';

export interface EnergyPlaces {
  clock: Point;
  board: Point;
  dam: Point;
  less: Point;
  more: Point;
  turbine: Point;
  solar: Point;
  battery: Point;
  line: Point;
  houses: Point[];
  /** From each machine to the transformer. */
  cables: Record<'dam' | 'turbine' | 'solar' | 'battery', Point[]>;
  /** From the transformer to a house. */
  toHouse: Point[][];
}

const WIDE_HOUSES: Point[] = [[126, 51], [149, 51], [134, 73], [157, 73]];
export const WIDE_ENERGY: EnergyPlaces = {
  clock: [150, 15], board: [94, 19], dam: [21, 43], less: [10, 74], more: [32, 74], turbine: [54, 38], solar: [82, 54], battery: [58, 74.5], line: [107, 53], houses: WIDE_HOUSES,
  cables: {
    dam: [[21, 60], [21, 64], [107, 64], [107, 59]],
    turbine: [[54, 59], [54, 64], [107, 64], [107, 59]],
    solar: [[82, 59], [82, 64], [107, 64], [107, 59]],
    battery: [[72, 74], [90, 74], [90, 64], [107, 64], [107, 59]],
  },
  toHouse: WIDE_HOUSES.map(([x, y]) => [[107, 59], [112, 62.5], [x, 62.5], [x, y < 60 ? 59 : 66]]),
};

const TALL_HOUSES: Point[] = [[13, 100], [38, 100], [63, 100], [88, 100]];
export const TALL_ENERGY: EnergyPlaces = {
  clock: [86, 12], board: [23, 19], dam: [83, 46], less: [73, 77], more: [92, 77], turbine: [56, 41], solar: [20, 54], battery: [19, 77], line: [48, 73], houses: TALL_HOUSES,
  cables: {
    dam: [[83, 62], [83, 66], [48, 66], [48, 70]],
    turbine: [[56, 62], [56, 66], [48, 66], [48, 70]],
    solar: [[20, 60], [20, 66], [48, 66], [48, 70]],
    battery: [[31, 77], [36, 77], [36, 66], [48, 66], [48, 70]],
  },
  toHouse: TALL_HOUSES.map(([x]) => [[48, 80], [48, 87], [x, 87], [x, 92]]),
};
