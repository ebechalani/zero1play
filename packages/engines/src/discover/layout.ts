// Where everything stands. Pure numbers, so that a test can look at every size of a stage.
import { fitGrid, type Size } from '@zero1/engine-sdk';
import { clamp } from '../kit/pictures.ts';
import { onMap, MAP } from './earth.ts';
import type { SkyId } from './pools.ts';

/** A round place: its middle and its width. */
export interface Spot {
  x: number;
  y: number;
  size: number;
}

/** Fingers need this much, and on a phone with many things a little less. */
export const LEAST = 48;

/* ---------- Pictures on their stands ---------- */

/** Rows that are pushed against each other, so that nobody stands in line like in a shop. */
export function meadow(count: number, { width, height }: Size, scale = 1): Spot[] {
  const grid = fitGrid({ count, width, height: height * 0.97, gap: 6, aspect: 0.86, max: 250 * scale * Math.max(1, height / 620) });
  const [cellX, cellY] = [Math.min(grid.width * 1.35, width / grid.cols), Math.min(grid.height * 1.12, height / grid.rows)];
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / grid.cols);
    const inRow = Math.min(grid.cols, count - row * grid.cols);
    const nudge = grid.rows > 1 && inRow === grid.cols ? (row % 2 ? 1 : -1) * Math.min(cellX * 0.1, (width - grid.cols * cellX) / 2 + (cellX - grid.width) / 2) : 0;
    const wave = ((i % 2 ? 1 : -1) * (cellY - grid.height)) / 3;
    return {
      x: width / 2 + (i % grid.cols - (inRow - 1) / 2) * cellX + nudge,
      y: height / 2 + (row - (grid.rows - 1) / 2) * cellY + wave,
      size: grid.width,
    };
  });
}

/* ---------- The solar system ---------- */

/** How big the balls are drawn, compared with the biggest one. True sizes would leave only dots beside the Sun. */
const SHARES: Partial<Record<SkyId, number>> = { mercury: 0.46, venus: 0.62, earth: 0.66, mars: 0.54, jupiter: 1, saturn: 0.98, uranus: 0.76, neptune: 0.76, pluto: 0.4 };
/** How far a planet stands above or below the middle, so that the big ones have room beside each other. */
const SWAY: Partial<Record<SkyId, number>> = { mercury: -0.5, venus: 0.62, earth: -0.62, mars: 0.5, jupiter: -0.42, saturn: 0.5, uranus: -0.62, neptune: 0.42, pluto: -0.75 };
const ROW: SkyId[] = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

export interface Sky {
  sun: Spot;
  planets: (Spot & { id: SkyId; orbit: number })[];
  /** The Moon goes around the Earth at this distance. */
  moon: { size: number; orbit: number } | null;
}

/** The Sun stands at the edge, and the planets follow in their order, each one on its own orbit. */
export function sky({ width, height }: Size, hasAll: boolean): Sky {
  const isWide = width > height;
  const [long, short] = isWide ? [width, height] : [height, width];
  const row = ROW.filter((id) => id !== 'pluto' || hasAll);
  const sunSize = clamp(short * 0.62, 90, long * 0.3);
  const start = sunSize * 0.62;
  // Neighbours stand on both sides of the middle, so they may overlap along the row.
  const step = (long - start) / (row.length + 0.35);
  const biggest = Math.min(short * 0.46, step * 1.75);
  const total = row.reduce((sum, id) => sum + 0.55 + SHARES[id]!, 0);
  let at = start;
  const planets = row.map((id) => {
    const share = ((0.55 + SHARES[id]!) / total) * (long - start - 4);
    const along = at + share / 2;
    at += share;
    const size = Math.max(biggest * SHARES[id]!, LEAST);
    const across = short / 2 + SWAY[id]! * (short / 2 - size / 2 - 6);
    const [x, y] = isWide ? [along, across] : [across, along];
    return { id, size, x, y, orbit: 0 };
  });
  const sun: Spot = isWide ? { x: sunSize * 0.12, y: height / 2, size: sunSize } : { x: width / 2, y: sunSize * 0.12, size: sunSize };
  const earth = planets.find(({ id }) => id === 'earth')!;
  return {
    sun,
    planets: planets.map((planet) => ({ ...planet, orbit: Math.hypot(planet.x - sun.x, planet.y - sun.y) })),
    moon: hasAll ? { size: LEAST, orbit: earth.size / 2 + 16 } : null,
  };
}

/* ---------- The map ---------- */

/** Pushes circles apart until none covers another, and keeps each of them as near to its home as possible. */
export function spread(homes: readonly (readonly [number, number])[], { width, height }: Size, size: number): Spot[] {
  const spots = homes.map(([x, y]) => ({ x, y }));
  const inside = (value: number, most: number) => clamp(value, size / 2, most - size / 2);
  for (let round = 0; round < 260; round++) {
    // The wish to be at home gets weaker, and room for everybody wins in the end.
    const pull = 0.06 * Math.max(0, 1 - round / 200);
    spots.forEach((spot, i) => {
      spot.x += (homes[i][0] - spot.x) * pull;
      spot.y += (homes[i][1] - spot.y) * pull;
    });
    spots.forEach((one, i) => {
      for (const other of spots.slice(i + 1)) {
        const [dx, dy] = [other.x - one.x || 0.1, other.y - one.y || 0.1];
        const far = Math.hypot(dx, dy);
        const missing = size * 1.06 - far;
        if (missing <= 0) continue;
        const [x, y] = [(dx / far) * missing * 0.5, (dy / far) * missing * 0.5];
        one.x -= x;
        one.y -= y;
        other.x += x;
        other.y += y;
      }
    });
    for (const spot of spots) {
      spot.x = inside(spot.x, width);
      spot.y = inside(spot.y, height);
    }
  }
  return spots.map((spot) => ({ ...spot, size }));
}

export interface Atlas {
  map: { x: number; y: number; width: number; height: number };
  /** The true places. */
  homes: [number, number][];
  spots: Spot[];
}

export function atlas(places: readonly (readonly [number, number])[], room: Size, scale = 1): Atlas {
  const width = Math.min(room.width * 0.98, (room.height * 0.98 * MAP.width) / MAP.height);
  const height = (width * MAP.height) / MAP.width;
  const map = { x: (room.width - width) / 2, y: (room.height - height) / 2, width, height };
  const homes = places.map((place): [number, number] => {
    const [x, y] = onMap(place);
    return [map.x + (x / MAP.width) * width, map.y + (y / MAP.height) * height];
  });
  const size = clamp(Math.sqrt((room.width * room.height) / places.length) * 0.56, LEAST, 150 * scale);
  return { map, homes, spots: spread(homes, room, size) };
}

/* ---------- The fence ---------- */

export interface Fence {
  rows: number;
  cols: number;
  plank: { width: number; height: number };
}

/** Boards stand in rows, each of them wide enough for a finger and higher than it is wide. */
export function fence(count: number, { width, height }: Size): Fence {
  const plans = [1, 2, 3, 4].map((rows) => {
    const cols = Math.ceil(count / rows);
    const high = height / rows - 8;
    const wide = Math.min((width - 16) / cols, high * 0.62, 190);
    return { rows, cols, plank: { width: wide, height: Math.min(high, wide * 3.2) } };
  });
  return plans.reduce((best, plan) => (plan.plank.width > best.plank.width * 1.12 ? plan : best));
}
