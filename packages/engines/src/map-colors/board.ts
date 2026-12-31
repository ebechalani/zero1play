// A round as something to look at: an island or a net, its colours, and how it lies on the screen.
import { createRng } from '@zero1/core';
import { coloursNeeded, type Neighbours } from './colouring.ts';
import { HEIGHT, turn, WIDTH, type Point } from './geometry.ts';
import { makeIsland, neighboursOf, type Island } from './island.ts';
import type { MapColorsRound } from './logic.ts';
import { makeNet, ropeLine, type Net } from './net.ts';
import { choosePaints, type PaintName } from './paints.ts';

export type Board = { neighbours: Neighbours; paints: PaintName[]; seed: number; places: number } & ({ form: 'map'; island: Island } | { form: 'net'; net: Net });

export function boardOf({ form, places, need, exact, seed }: MapColorsRound): Board {
  const drawn = form === 'map' ? { form, island: makeIsland(seed, places, need) } : { form, net: makeNet(seed, places, need) };
  const [count, pairs] = drawn.form === 'map' ? [drawn.island.regions.length, drawn.island.borders] : [drawn.net.lamps.length, drawn.net.ropes];
  const neighbours = neighboursOf(count, pairs);
  return { ...drawn, neighbours, seed, places: count, paints: choosePaints(createRng(seed), coloursNeeded(neighbours) + (exact ? 0 : 1)) };
}

/** Where a board lies on the screen, in pixels. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  /** It stands upright: x and y have changed places. */
  isTurned: boolean;
}

export interface Place {
  at: Point;
  /** How far it is from there to the edge. */
  room: number;
  outline: Point[];
  /** Where the sign of its colour stands, and how wide it may be. */
  sign: { at: Point; size: number };
}
/** The board in pixels. */
export interface View {
  scale: number;
  places: Place[];
  /** Common borders, or ropes. */
  links: { a: number; b: number; line: Point[] }[];
  shores: Point[][];
  rivers: Point[][];
}

export function viewOf(board: Board, { x, y, width, height, isTurned }: Frame): View {
  const [wide, high] = isTurned ? [HEIGHT, WIDTH] : [WIDTH, HEIGHT];
  const scale = Math.min(width / wide, height / high);
  const put = (point: Point): Point => {
    const [px, py] = isTurned ? turn(point) : point;
    return [Math.round((x + (px / wide) * width) * 10) / 10, Math.round((y + (py / high) * height) * 10) / 10];
  };
  if (board.form === 'net') {
    const { lamps, size, ropes } = board.net;
    const room = size * scale;
    const at = lamps.map((lamp) => put(lamp));
    return {
      scale,
      places: at.map((middle) => ({ at: middle, room, outline: [], sign: { at: middle, size: room * 1.28 } })),
      links: ropes.map(({ a, b }) => ({ a, b, line: ropeLine(at[a]!, at[b]!) })),
      shores: [],
      rivers: [],
    };
  }
  const { regions, borders, shores, rivers } = board.island;
  return {
    scale,
    places: regions.map(({ outline, at, room }, i) => {
      const river = rivers.find(({ region }) => region === i);
      // Beside a river, the sign moves away from the water.
      const [mx, my] = river?.line[0] ?? at;
      const far = Math.hypot(at[0] - mx, at[1] - my) || 1;
      const aside = river ? 0.36 * room : 0;
      const middle: Point = [at[0] + ((at[0] - mx) / far) * aside, at[1] + ((at[1] - my) / far) * aside];
      return { at: put(at), room: room * scale, outline: outline.map(put), sign: { at: put(middle), size: Math.min(room * scale * (river ? 1 : 1.35), 150) } };
    }),
    links: borders.map(({ a, b, line }) => ({ a, b, line: line.map(put) })),
    shores: shores.map((shore) => shore.map(put)),
    rivers: rivers.map(({ line }) => line.map(put)),
  };
}
