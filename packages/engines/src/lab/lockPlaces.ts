// Where the water, the gates and the boats of a canal lock are.
import { heightOf, type Way } from './lock.ts';
import type { Point, Room } from './screen.ts';

/** Water below the surface when a basin is as empty as it gets. */
const DEEP = 11;

export interface LockPlaces {
  gates: number[];
  /** Length of a boat. */
  boat: number;
  /** The surface of the water so many steps above the lower canal. */
  surface(steps: number): number;
  /** The bottom of a basin. */
  floor(basin: number): number;
  /** Upper edge of a gate. */
  gateTop(gate: number): number;
  /** Left and right end of a basin. */
  span(basin: number): Point;
  knob(gate: number): Point;
  wheel(sluice: number): Point;
  /** The small tunnel around a gate, from the higher to the lower water. */
  tunnel(sluice: number): Point[];
}

export function lockPlaces({ isWide, view }: Room, chambers: number): LockPlaces {
  const gates = isWide ? (chambers === 1 ? [54, 114] : [44, 86, 128]) : chambers === 1 ? [29, 71] : [22, 50, 78];
  // A high window makes a high hill. There has to be room for the knobs above it and for the wheel below.
  const low = Math.max(isWide ? 55 : 78, Math.min(view.top + view.height - 28.5, isWide ? 63 : 92));
  const step = Math.min((low - Math.max(view.top + 34, isWide ? 12 : 16)) / chambers, (isWide ? 31 : 40) / (chambers === 1 ? 1 : 1.6));
  const surface = (steps: number) => low - steps * step;
  const floor = (basin: number) => surface(Math.max(0, basin - 1)) + DEEP;
  const wheel = (sluice: number): Point => (sluice === 0 ? [gates[0], floor(0) + 7.4] : [gates[sluice] + 9, floor(sluice + 1) + 9]);
  return {
    gates, surface, floor, wheel,
    boat: isWide ? (chambers === 1 ? 31 : 27) : chambers === 1 ? 26 : 20,
    gateTop: (gate) => surface(Math.min(gate + 1, chambers)) - 3,
    span: (basin) => [basin === 0 ? view.left - 2 : gates[basin - 1], basin > chambers ? view.left + view.width + 2 : gates[basin]],
    knob: (gate) => [gates[gate], surface(Math.min(gate + 1, chambers)) - 13],
    tunnel(sluice) {
      const [x, y] = wheel(sluice);
      if (sluice === 0) return [[x + 9, floor(1)], [x + 9, y], [x - 9, y], [x - 9, floor(0)]];
      return [[x, floor(sluice + 1)], [x, floor(sluice) - 4], [gates[sluice] - 3, floor(sluice) - 4]];
    },
  };
}

/** Where a boat floats. One that has arrived makes room when another one still needs the canal. */
export function boatPlace(places: LockPlaces, full: boolean[], basin: number, way: Way, isLeaving: boolean, room: Room): Point {
  const { view, isWide } = room;
  const [from, to] = places.span(basin);
  const last = full.length + 1;
  const [y] = [places.surface(heightOf(full, basin))];
  if (isLeaving) return [way === 'up' ? view.left + view.width + 24 : view.left - 24, y];
  if (basin > 0 && basin < last) return [(from + to) / 2, y];
  // In the open canal it waits close to the gate, also in a wide window.
  const beside = places.boat / 2 + (isWide ? 5 : 1.5);
  return [basin === 0 ? places.gates[0] - beside : places.gates.at(-1)! + beside, y];
}
