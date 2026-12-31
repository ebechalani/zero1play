import { createRng, EMPTY_CATALOG, type Difficulty, type PlanContext } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { boardOf, viewOf } from './board.ts';
import { coloursNeeded, isFinished, lasting, nearestSolution, nextStep, possible, twins, type Neighbours } from './colouring.ts';
import { distance, isInside, lengthOf, toLine, turn, type Point } from './geometry.ts';
import { CLEAR, TIGHT } from './island.ts';
import { neighbourTowards, planRoom } from './layout.ts';
import { FEWEST, mapColors, MOST, type Form, type MapColorsRound } from './logic.ts';
import { CLEAR_ANGLE, ropeLine } from './net.ts';

const LEVELS = [1, 2, 3] as const;
const context = (difficulty: Difficulty, seed: number, rounds: number | null = null): PlanContext => ({
  lang: 'en', numerals: 'western', difficulty, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined,
  rules: { rounds, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars', passAccuracy: 0.6 },
});
const plan = (form: Form, difficulty: Difficulty, seed: number, rounds?: number) => mapColors.plan(mapColors.schema.parse({ form }), context(difficulty, seed, rounds));
const seeds = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
/** Every size with both numbers of colours, a few times. */
const rounds = (form: Form, times: number): MapColorsRound[] =>
  Array.from({ length: MOST - FEWEST + 1 }, (_, i) => FEWEST + i).flatMap((places) =>
    ([3, 4] as const).flatMap((need) => seeds(times).map((seed) => ({ form, places, need, exact: seed % 2 === 0, seed: seed * 7919 + places }))),
  );

/** The slow and certain way: every colouring there is. */
function canBeColoured(neighbours: Neighbours, colours: number, paints: number[] = []): boolean {
  if (paints.length === neighbours.length) return true;
  return possible(neighbours, paints, paints.length, colours).some((colour) => canBeColoured(neighbours, colours, [...paints, colour]));
}
function randomNet(seed: number, count: number, share: number): Neighbours {
  const rng = createRng(seed);
  const pairs = Array.from({ length: count }, (_, a) => Array.from({ length: a }, (_, b) => [a, b] as const)).flat().filter(() => rng.next() < share);
  return Array.from({ length: count }, (_, i) => pairs.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
}

describe('colouring', () => {
  it('knows the smallest number of colours', () => {
    for (const seed of seeds(60)) {
      const net = randomNet(seed, 7, 0.25 + (seed % 5) * 0.12);
      const need = coloursNeeded(net);
      expect(canBeColoured(net, need)).toBe(true);
      if (need > 1) expect(canBeColoured(net, need - 1)).toBe(false);
    }
  });
  it('finds the solution with the fewest changes', () => {
    for (const seed of seeds(40)) {
      const rng = createRng(seed);
      const net = randomNet(seed, 6, 0.4);
      const paints = net.map(() => rng.int(0, 3));
      const best = nearestSolution(net, paints, 3);
      let least = Infinity;
      for (let code = 0; code < 3 ** 6; code++) {
        const all = net.map((_, i) => (Math.floor(code / 3 ** i) % 3) + 1);
        if (isFinished(net, all)) least = Math.min(least, all.filter((colour, i) => paints[i] && paints[i] !== colour).length);
      }
      if (!best) expect(least).toBe(Infinity);
      else {
        expect(isFinished(net, best)).toBe(true);
        expect(best.filter((colour, i) => paints[i] && paints[i] !== colour)).toHaveLength(least);
      }
    }
  });
  it('helps to the end from any muddle, never makes twins, and shows the place with one colour left', () => {
    for (const round of rounds('net', 2)) {
      const { neighbours, paints: pots } = boardOf(round);
      const rng = createRng(round.seed);
      let paints = neighbours.map(() => rng.int(0, pots.length));
      let steps = 0;
      for (let step = nextStep(neighbours, paints, pots.length); step; step = nextStep(neighbours, paints, pots.length)) {
        const isClean = nearestSolution(neighbours, paints, pots.length)!.every((colour, i) => !paints[i] || paints[i] === colour);
        const single = paints.some((paint, i) => !paint && possible(neighbours, paints, i, pots.length).length === 1);
        if (isClean && single) expect(possible(neighbours, paints, step.place, pots.length)).toEqual([step.colour]);
        paints = paints.map((paint, i) => (i === step.place ? step.colour : step.wipe.includes(i) ? 0 : paint));
        expect(twins(neighbours, paints).flat()).not.toContain(step.place);
        expect(steps++).toBeLessThan(60);
      }
      expect(isFinished(neighbours, paints)).toBe(true);
    }
  });
  it('tells which colours lead on and which into a dead end', () => {
    for (const seed of seeds(40)) {
      const rng = createRng(seed);
      const net = randomNet(seed, 6, 0.4);
      const paints = net.map((_, i) => (i > 2 ? 0 : rng.int(0, 3)));
      if (twins(net, paints).length > 0) continue;
      const place = paints.indexOf(0);
      const ends = (now: number[]): boolean => {
        const empty = now.indexOf(0);
        return empty < 0 ? isFinished(net, now) : [1, 2, 3].some((colour) => ends(now.with(empty, colour)));
      };
      expect(lasting(net, paints, place, 3)).toEqual([1, 2, 3].filter((colour) => ends(paints.with(place, colour))));
    }
  });
});

describe('rounds', () => {
  it('grow within a level and from level to level, and end without a colour to spare', () => {
    for (const form of ['map', 'net'] as const) {
      for (const seed of seeds(30)) {
        const [one, two, three] = LEVELS.map((level) => plan(form, level, seed));
        for (const level of [one!, two!, three!]) {
          expect(level.map(({ places }) => places)).toEqual(level.map(({ places }) => places).sort((a, b) => a - b));
          expect(level.at(-1)!.exact).toBe(true);
        }
        expect([one![0]!.places, one!.at(-1)!.places]).toEqual([5, 6]);
        expect(two!.every(({ places }) => places >= 8 && places <= 10)).toBe(true);
        expect(three!.every(({ places, exact }) => places >= 13 && places <= 16 && exact)).toBe(true);
        expect(one!.map(({ exact }) => exact)).toEqual([false, false, true]);
      }
    }
  });
});

describe.each(['map', 'net'] as const)('every %s', (form) => {
  it('has the wished size, can be solved with its pots, and with none less when it says so', { timeout: 60_000 }, () => {
    for (const round of rounds(form, 3)) {
      const board = boardOf(round);
      const need = coloursNeeded(board.neighbours);
      expect(board.places, JSON.stringify(round)).toBe(round.places);
      expect(board.paints).toHaveLength(need + (round.exact ? 0 : 1));
      expect(new Set(board.paints).size).toBe(board.paints.length);
      expect(nearestSolution(board.neighbours, board.neighbours.map(() => 0), board.paints.length)).not.toBeNull();
      // Everything hangs together, and everybody has a neighbour.
      const seen = new Set([0]);
      for (const place of seen) board.neighbours[place]!.forEach((other) => seen.add(other));
      expect(seen.size).toBe(board.places);
    }
  });
  it('needs as many colours as wished at every level', { timeout: 60_000 }, () => {
    const all = LEVELS.flatMap((level) => seeds(12).flatMap((seed) => plan(form, level, seed)));
    expect(all.filter((round) => coloursNeeded(boardOf(round).neighbours) !== round.need)).toEqual([]);
  });
});

describe('islands', () => {
  const islands = rounds('map', 3).map((round) => {
    const board = boardOf(round);
    return board.form === 'map' ? { ...board, name: JSON.stringify(round) } : null!;
  });
  it('have no neighbours that only meet at a corner', () => {
    for (const { island, name } of islands) for (const { line } of island.borders) expect(lengthOf(line), name).toBeGreaterThanOrEqual(CLEAR);
  });
  it('call exactly those regions neighbours whose edges meet', () => {
    for (const { island: { regions, borders }, neighbours, name } of islands) {
      regions.forEach(({ outline }, a) => regions.forEach((other, b) => {
        if (b <= a) return;
        const shared = outline.filter((point) => toLine(point, other.outline, true) < 0.2).length;
        if (neighbours[a]!.includes(b)) expect(shared, name).toBeGreaterThan(3);
        else expect(shared, `${name}: ${a} and ${b}`).toBe(0);
      }));
      for (const { a, b, line } of borders) {
        for (const point of line) expect(Math.max(toLine(point, regions[a]!.outline, true), toLine(point, regions[b]!.outline, true)), name).toBeLessThan(0.2);
      }
    }
  });
  it('do not overlap, and have room for a finger', () => {
    for (const { island: { regions }, name } of islands) {
      regions.forEach(({ at, room, outline }, a) => {
        expect(isInside(at, outline), name).toBe(true);
        expect(room, name).toBeGreaterThanOrEqual(TIGHT);
        regions.forEach((other, b) => a !== b && expect(isInside(at, other.outline), name).toBe(false));
      });
    }
  });
  it('have rivers that never cross a border', () => {
    expect(islands.filter(({ island }) => island.rivers.length > 0).length).toBeGreaterThan(islands.length / 3);
    for (const { island: { rivers, borders }, name } of islands) for (const { line } of rivers) {
      for (const point of line) for (const border of borders) expect(toLine(point, border.line), name).toBeGreaterThan(20);
    }
  });
});

describe('nets', () => {
  const nets = rounds('net', 4).flatMap((round) => {
    const board = boardOf(round);
    return board.form === 'net' ? [board.net] : [];
  });
  const crosses = (a: Point, b: Point, c: Point, d: Point) => {
    const side = (p: Point, q: Point, r: Point) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  it.each([false, true])('have ropes that never cross and never run over another lamp (turned: %s)', (isTurned) => {
    for (const { lamps, size, ropes } of nets) {
      const at = lamps.map((lamp) => (isTurned ? turn(lamp) : lamp));
      const lines = ropes.map(({ a, b }) => ropeLine(at[a]!, at[b]!));
      ropes.forEach(({ a, b }, i) => {
        at.forEach((lamp, k) => k !== a && k !== b && expect(toLine(lamp, lines[i]!)).toBeGreaterThan(size + 15));
        ropes.forEach((other, j) => {
          if (j <= i || [other.a, other.b].some((end) => end === a || end === b)) return;
          const isCrossed = lines[i]!.some((point, s) => s > 0 && lines[j]!.some((end, u) => u > 0 && crosses(lines[i]![s - 1]!, point, lines[j]![u - 1]!, end)));
          expect(isCrossed).toBe(false);
        });
      });
    }
  });
  it('leave a gap between lamps, and an angle between ropes', () => {
    expect(CLEAR_ANGLE).toBeGreaterThanOrEqual(20);
    for (const { lamps, size } of nets) lamps.forEach((lamp, a) => lamps.forEach((other, b) => b > a && expect(distance(lamp, other)).toBeGreaterThan(2 * size + 40)));
  });
});

describe('on the screen', () => {
  const STAGES = [[340, 380], [560, 250], [374, 560], [600, 560], [900, 640], [1500, 900]] as const;
  it('everything lies inside and is big enough to touch, with any number of pots', () => {
    for (const [width, height] of STAGES) for (const buttons of [3, 4, 5, 6]) for (const scale of [1, 1.4]) for (const isRtl of [false, true]) {
      const { panel, frame, pots } = planRoom({ width, height, buttons, scale, isRtl });
      const name = JSON.stringify({ width, height, buttons, scale });
      const rows = Math.ceil(buttons / pots.cols);
      const block = { width: pots.cols * pots.size + (pots.cols - 1) * pots.gap, height: rows * pots.size + (rows - 1) * pots.gap };
      expect(pots.size, name).toBeGreaterThanOrEqual(48);
      expect(pots.x >= 0 && pots.y >= 0 && pots.x + block.width <= width && pots.y + block.height <= height, name).toBe(true);
      expect(pots.x >= panel.x + panel.width || pots.x + block.width <= panel.x || pots.y >= panel.y + panel.height, name).toBe(true);
      expect(frame.x >= panel.x && frame.y >= panel.y && frame.x + frame.width <= panel.x + panel.width && frame.y + frame.height <= panel.y + panel.height, name).toBe(true);
    }
  });
  it('the smallest places have room for a circle of 34 pixels on the smallest phone', () => {
    let least = Infinity;
    for (const form of ['map', 'net'] as const) for (const seed of seeds(6)) for (const round of plan(form, 3, seed)) {
      const board = boardOf(round);
      for (const [width, height] of [[340, 380], [560, 250]] as const) {
        const { frame } = planRoom({ width, height, buttons: board.paints.length + 1, scale: 1, isRtl: false });
        least = Math.min(least, ...viewOf(board, frame).places.map(({ room, at, outline }) => 2 * (outline.length ? toLine(at, outline, true) : room)));
      }
    }
    // The finger may also come down a little beside it.
    expect(least).toBeGreaterThanOrEqual(34);
  });
  it('arrow keys reach the places. Hardly ever one is left to Tab', () => {
    let missed = 0;
    for (const round of (['map', 'net'] as const).flatMap((form) => LEVELS.flatMap((level) => seeds(5).flatMap((seed) => plan(form, level, seed))))) {
      const { places } = viewOf(boardOf(round), { x: 0, y: 0, width: 1000, height: 720, isTurned: false });
      const seen = new Set([0]);
      for (const place of seen) for (const way of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) seen.add(neighbourTowards(places, place, way));
      missed += places.length - seen.size;
    }
    expect(missed).toBeLessThanOrEqual(1);
  });
});
