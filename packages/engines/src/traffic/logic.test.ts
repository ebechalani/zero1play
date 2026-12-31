import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { dress } from './fleet.ts';
import { reportsFor } from './grade.ts';
import { coverOf, GATE, isOut, moved, neighbourOf, rangeOf, readJam, SIDE, TAXI, wayOut, type Jam, type Move, type Places } from './jam.ts';
import { JAMS } from './jams.ts';
import { KERB, layTable, PARK } from './layout.ts';
import { PER_SIZE, SIZES, traffic } from './logic.ts';
import { spotsOf } from './Marks.tsx';
import { after } from './useJam.ts';

const STEPS = { small: [2, 6], middle: [7, 12], great: [13, 22] } as const;
const sizeOf = (index: number) => SIZES[Math.floor(index / PER_SIZE)];
/** Drives one place after the other, as with the keys: nobody may be in the way. */
function drive(jam: Jam, places: Places, { vehicle, to }: Move): Places {
  let now = places;
  while (now[vehicle] !== to) {
    const step = now[vehicle] + Math.sign(to - now[vehicle]);
    const { from, to: far } = rangeOf(jam, now, vehicle);
    expect(step >= from && step <= far).toBe(true);
    now = moved(now, { vehicle, to: step });
  }
  return now;
}
/** Counts moves in another way than the game does: layer by layer, and it only knows that two vehicles cannot share a place. */
function shortest({ vehicles }: Jam, start: Places): number {
  const taken = new Int32Array(SIDE * SIDE);
  let look = 0;
  const fits = (places: Places) => {
    look++;
    return vehicles.every(({ length, isAcross, lane }, i) => {
      for (let k = places[i]; k < places[i] + length; k++) {
        const cell = isAcross ? lane * SIDE + k : k * SIDE + lane;
        if (k < 0 || k >= SIDE || taken[cell] === look) return false;
        taken[cell] = look;
      }
      return true;
    });
  };
  let layer: Places[] = [start];
  const seen = new Set([start.join('')]);
  for (let moves = 0; layer.length > 0; moves++) {
    if (layer.some((places) => places[TAXI] === GATE)) return moves;
    const next: Places[] = [];
    for (const places of layer) for (const i of places.keys()) for (const step of [-1, 1])
      for (let now = places.with(i, places[i] + step); fits(now); now = now.with(i, now[i] + step)) {
        if (seen.has(now.join(''))) continue;
        seen.add(now.join(''));
        next.push(now);
      }
    layer = next;
  }
  return Infinity;
}

describe('the car parks', () => {
  const jams = JAMS.map(([moves, code], index) => ({ moves, code, index }));

  it('are 24 of each size, from the easiest to the hardest', () => {
    expect(jams).toHaveLength(PER_SIZE * SIZES.length);
    for (const { moves, index } of jams) {
      const [least, most] = STEPS[sizeOf(index)];
      expect(moves).toBeGreaterThanOrEqual(least);
      expect(moves).toBeLessThanOrEqual(most);
      if (index % PER_SIZE > 0) expect(moves).toBeGreaterThanOrEqual(jams[index - 1].moves);
    }
  });
  it('are all different, also upside down, and whatever the order of the vehicles', () => {
    const pictures = jams.flatMap(({ code }) =>
      [false, true].map((isMirrored) => {
        const { vehicles, start } = readJam(code, isMirrored);
        return vehicles.map(({ length, isAcross, lane }, i) => `${length}${isAcross}${lane}${start[i]}`).sort().join('|');
      }),
    );
    expect(new Set(pictures).size).toBe(pictures.length);
  });
  it('have vehicles that fit, and only the taxi in its lane', () => {
    for (const { code, index } of jams)
      for (const isMirrored of [false, true]) {
        const jam = readJam(code, isMirrored);
        const covered = coverOf(jam, jam.start).filter((vehicle) => vehicle >= 0).length;
        expect(covered).toBe(jam.vehicles.reduce((sum, { length }) => sum + length, 0));
        jam.vehicles.forEach(({ length }, i) => expect(jam.start[i] >= 0 && jam.start[i] + length <= SIDE).toBe(true));
        expect(jam.vehicles[TAXI]).toEqual({ length: 2, isAcross: true, lane: isMirrored ? 3 : 2 });
        expect(jam.vehicles.filter(({ isAcross, lane }) => isAcross && lane === jam.vehicles[TAXI].lane)).toHaveLength(1);
        if (sizeOf(index) === 'small') expect(jam.vehicles.length).toBeLessThanOrEqual(6);
      }
  });
  it.each(SIZES)('can be solved in the number of moves that is written there, and not in fewer: %s', { timeout: 60_000 }, (size) => {
    for (const { moves, code, index } of jams.filter(({ index }) => sizeOf(index) === size)) {
      const jam = readJam(code, index % 2 === 1);
      const way = wayOut(jam, jam.start);
      expect(way).toHaveLength(moves);
      expect(isOut(way.reduce((places, move) => drive(jam, places, move), jam.start))).toBe(true);
      expect(shortest(jam, jam.start)).toBe(moves);
    }
  });
  it('lead out from wherever a child has come, one move less after every hint', () => {
    for (const { code, index } of jams.filter(({ index }) => index % 5 === 0)) {
      const jam = readJam(code);
      const rng = createRng(index + 1);
      let places = jam.start;
      for (let i = 0; i < 25; i++) {
        const free = jam.vehicles.flatMap((vehicle, i) => spotsOf(vehicle, places[i], rangeOf(jam, places, i)).map(({ to }) => ({ vehicle: i, to })));
        const next = moved(places, rng.pick(free));
        if (!isOut(next)) places = next;
      }
      const way = wayOut(jam, places);
      expect(way.length).toBeGreaterThan(0);
      expect(wayOut(jam, drive(jam, places, way[0]))).toHaveLength(way.length - 1);
    }
  });
});

describe('driving', () => {
  // The taxi, a lorry across its way, and a car in the corner.
  const jam = readJam('acD4a0');
  it('knows the free places and who is in the way', () => {
    expect(rangeOf(jam, jam.start, TAXI)).toEqual({ from: 0, to: 2 });
    expect(neighbourOf(jam, jam.start, TAXI, 1)).toBe(1);
    expect(neighbourOf(jam, jam.start, TAXI, -1)).toBeNull();
    expect(rangeOf(jam, jam.start, 1)).toEqual({ from: 0, to: 3 });
    expect(spotsOf(jam.vehicles[TAXI], 1, { from: 0, to: 2 })).toEqual([{ cell: 0, to: 0, direction: -1 }, { cell: 3, to: 2, direction: 1 }]);
  });
  it('counts a vehicle that goes on once, and one that comes back not at all', () => {
    const start = { places: jam.start, way: [] };
    const one = after(start, { vehicle: 1, to: 1 });
    const two = after(one, { vehicle: 1, to: 3 });
    expect(two.way).toEqual([{ vehicle: 1, from: 0, to: 3 }]);
    expect(after(two, { vehicle: 1, to: 0 })).toEqual(start);
    expect(after(two, { vehicle: TAXI, to: GATE }).way).toHaveLength(2);
  });
  it('rewards elegance and forgives detours', () => {
    const stars = (moves: number, best: number) => reportsFor(moves, best).filter(({ correct }) => correct).length;
    for (const [best] of JAMS) {
      expect(stars(best, best)).toBe(3);
      expect(stars(best + 1, best)).toBe(3);
      expect(stars(best * 2 + 2, best)).toBe(2);
      expect(stars(best * 9, best)).toBe(1);
    }
    expect(reportsFor(5, 5).filter(({ quiet }) => !quiet)).toEqual([{ question: 'out', correct: true }]);
  });
});

it('gives every vehicle a look of its own', () => {
  JAMS.forEach(([, code], index) => {
    const jam = readJam(code);
    const looks = dress(jam, index);
    expect(new Set(looks.map(({ model, paint }) => `${model} ${paint}`)).size).toBe(jam.vehicles.length);
    looks.forEach(({ model, heading }, i) => {
      expect(['left', 'right'].includes(heading)).toBe(jam.vehicles[i].isAcross);
      if (model === 'fireEngine') expect(jam.vehicles[i].isAcross).toBe(false);
    });
    expect(looks[TAXI]).toEqual({ model: 'taxi', paint: 'red', heading: 'right' });
  });
});

it('plans car parks that get harder and never come twice', () => {
  const plan = (difficulty: Difficulty, seed: number, rounds: number | null) =>
    traffic.plan(traffic.schema.parse({}), { difficulty, rng: createRng(seed), rules: { rounds }, catalog: EMPTY_CATALOG } as PlanContext);
  for (const difficulty of [1, 2, 3] as const)
    for (const rounds of [null, 1, 7, 20])
      for (let seed = 1; seed <= 30; seed++) {
        const jams = plan(difficulty, seed, rounds).map(({ jam }) => jam);
        if (rounds) expect(jams).toHaveLength(rounds);
        expect(new Set(jams).size).toBe(jams.length);
        expect(jams).toEqual(jams.toSorted((a, b) => a - b));
        for (const jam of jams) expect(sizeOf(jam)).toBe(SIZES[difficulty - 1]);
      }
});

it('has a size with the greatest jams only, and gives none of them twice', () => {
  const config = traffic.schema.parse({ levels: { 1: { size: 'greatest' } } });
  for (const rounds of [1, 3, 12, 20])
    for (let seed = 1; seed <= 30; seed++) {
      const jams = traffic.plan(config, { difficulty: 1, rng: createRng(seed), rules: { rounds }, catalog: EMPTY_CATALOG } as PlanContext).map(({ jam }) => jam);
      expect(new Set(jams).size).toBe(rounds);
      for (const jam of jams) expect(JAMS[jam][0]).toBeGreaterThanOrEqual(rounds > 12 ? 13 : 16);
    }
});

it('fits every stage, with places as large as a finger wherever that is possible', () => {
  for (const [width, height, least] of [[340, 380, 45], [340, 430, 48], [374, 560, 53], [560, 250, 36], [660, 300, 44], [1000, 560, 80], [1500, 900, 130]]) {
    for (const scale of [1, 1.6]) {
      const { unit, plate, park, tools, isWide } = layTable({ width, height }, scale);
      if (scale === 1) expect(unit).toBeGreaterThanOrEqual(least);
      expect(plate.x).toBeGreaterThanOrEqual(0);
      expect(plate.y).toBeGreaterThanOrEqual(0);
      expect(plate.x + plate.width).toBeLessThanOrEqual(width);
      expect(plate.y + plate.height).toBeLessThanOrEqual(height);
      const kerb = { left: (park.x - KERB) * unit, top: (park.y - KERB) * unit };
      expect(kerb.left + PARK * unit).toBeLessThanOrEqual(plate.width + 0.5);
      expect(kerb.top + PARK * unit).toBeLessThanOrEqual(plate.height + 0.5);
      // Three buttons in a row or in a column.
      if (isWide) expect(tools.width).toBeLessThanOrEqual(kerb.left + 0.5);
      else expect(tools.y).toBeGreaterThanOrEqual(kerb.top + PARK * unit - 0.5);
      expect((isWide ? tools.height : tools.width) / tools.cap).toBeGreaterThan(3.8);
    }
  }
});
