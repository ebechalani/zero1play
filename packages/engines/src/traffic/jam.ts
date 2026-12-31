// The rules of the car park: who stands where, who can drive how far, and the shortest way out.
// Pure functions without a screen, so that tests can play every jam.

/** Places in each direction. */
export const SIDE = 6;
/** The taxi is always the first vehicle. When it stands here, its nose is at the gate. */
export const TAXI = 0;
export const GATE = SIDE - 2;

export interface Vehicle {
  length: 2 | 3;
  /** It drives left and right. All others drive up and down. */
  isAcross: boolean;
  /** Its row when it drives across, otherwise its column. */
  lane: number;
}

/** A car park. Vehicles never change, only their places do. */
export interface Jam {
  vehicles: Vehicle[];
  start: Places;
}
/** The first place of every vehicle in its lane, from the left or from above. */
export type Places = readonly number[];
export interface Move {
  vehicle: number;
  to: number;
}

const KINDS: Record<string, Pick<Vehicle, 'length' | 'isAcross'>> = {
  a: { length: 2, isAcross: true },
  A: { length: 3, isAcross: true },
  d: { length: 2, isAcross: false },
  D: { length: 3, isAcross: false },
};

/** Two signs for each vehicle: `a` drives across and `d` down, capitals are three places long. Then its first place, 0 to z, row by row. */
export function readJam(code: string, isMirrored = false): Jam {
  const vehicles: Vehicle[] = [];
  const start: number[] = [];
  for (let i = 0; i < code.length; i += 2) {
    const { length, isAcross } = KINDS[code[i]];
    const cell = parseInt(code[i + 1], 36);
    const [row, col] = [Math.floor(cell / SIDE), cell % SIDE];
    // Only up and down change sides. The gate stays on the right.
    const top = isMirrored ? SIDE - row - (isAcross ? 1 : length) : row;
    vehicles.push({ length, isAcross, lane: isAcross ? top : col });
    start.push(isAcross ? col : top);
  }
  return { vehicles, start };
}

const cellOf = ({ isAcross, lane }: Vehicle, place: number) => (isAcross ? lane * SIDE + place : place * SIDE + lane);

/** Which vehicle covers each place, or -1. */
export function coverOf({ vehicles }: Jam, places: Places): Int8Array {
  const cover = new Int8Array(SIDE * SIDE).fill(-1);
  vehicles.forEach((vehicle, i) => {
    for (let k = 0; k < vehicle.length; k++) cover[cellOf(vehicle, places[i] + k)] = i;
  });
  return cover;
}

/** The places that a vehicle can reach without anybody making room. */
export function rangeOf(jam: Jam, places: Places, i: number, cover = coverOf(jam, places)): { from: number; to: number } {
  const vehicle = jam.vehicles[i];
  let [from, to] = [places[i], places[i]];
  while (from > 0 && cover[cellOf(vehicle, from - 1)] < 0) from--;
  while (to + vehicle.length < SIDE && cover[cellOf(vehicle, to + vehicle.length)] < 0) to++;
  return { from, to };
}

/** Who stands in the way when a vehicle wants to go on, or null for the kerb. */
export function neighbourOf(jam: Jam, places: Places, i: number, direction: 1 | -1): number | null {
  const { from, to } = rangeOf(jam, places, i);
  const next = direction > 0 ? to + jam.vehicles[i].length : from - 1;
  return next < 0 || next >= SIDE ? null : coverOf(jam, places)[cellOf(jam.vehicles[i], next)];
}

export const moved = (places: Places, { vehicle, to }: Move): Places => places.with(vehicle, to);
export const isOut = (places: Places) => places[TAXI] === GATE;

/** One of the shortest ways from here until the taxi is at the gate. Every jam of the game has one, from everywhere that can be reached. */
export function wayOut(jam: Jam, places: Places): Move[] {
  if (isOut(places)) return [];
  // Every position is one number: a lane has five places at most.
  const weights = jam.vehicles.map((_, i) => 5 ** i);
  const keyOf = (at: Places) => at.reduce((sum, place, i) => sum + place * weights[i], 0);
  const seen = new Set([keyOf(places)]);
  const all: { places: Places; move: Move; before: number }[] = [{ places, move: { vehicle: TAXI, to: places[TAXI] }, before: -1 }];
  for (let i = 0; i < all.length; i++) {
    const now = all[i].places;
    const key = keyOf(now);
    const cover = coverOf(jam, now);
    for (let vehicle = 0; vehicle < jam.vehicles.length; vehicle++) {
      const { from, to } = rangeOf(jam, now, vehicle, cover);
      for (let place = from; place <= to; place++) {
        const next = key + (place - now[vehicle]) * weights[vehicle];
        if (seen.has(next)) continue;
        seen.add(next);
        const move = { vehicle, to: place };
        all.push({ places: moved(now, move), move, before: i });
        if (vehicle === TAXI && place === GATE) return trace(all);
      }
    }
  }
  return [];
}

function trace(all: readonly { move: Move; before: number }[]): Move[] {
  const way: Move[] = [];
  for (let i = all.length - 1; all[i].before >= 0; i = all[i].before) way.push(all[i].move);
  return way.reverse();
}
