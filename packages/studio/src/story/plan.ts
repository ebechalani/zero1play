// Where everything on the map of a story stands, in rem and from the reading side.
// Arabic mirrors the finished map, so nothing here has to know about it.
import type { MapScene, MapWay, StoryMap } from '@zero1/core';

export const CARD = { width: 15, height: 5 };
/** From one lane to the next. */
const LANE = 17.5;
/** Between two rows: room for a plus and, below it, for ways that come from the side. */
const GAP = 4.25;
const EDGE = 1.5;
/** How round the ways are. */
const BEND = 0.9;
/** From the lower edge of a card to the middle of what stands below it. */
const SIGN = 1.6;

export interface Spot {
  x: number;
  y: number;
}

/** The corner of a card where reading begins. The title page stands in row -1. */
export const cardAt = (row: number, lane: number): Spot => ({ x: EDGE + lane * LANE, y: EDGE + (row + 1) * (CARD.height + GAP) });
const middle = (lane: number) => cardAt(0, lane).x + CARD.width / 2;

/** The middle of the plus that stands behind a scene, on one of its ways. */
export const signAt = (row: number, lane: number): Spot => ({ x: middle(lane), y: cardAt(row, 0).y + CARD.height + SIGN });
/** The middle of the note beside a game: "If it was hard". */
export const noteAt = (row: number, lane: number): Spot => ({ x: middle(lane), y: cardAt(row, 0).y + CARD.height / 2 });

/** `lanes` keeps room for that many, so that nothing jumps when the first branch grows. */
export function sizeOf(map: Pick<StoryMap, 'rows' | 'lanes'>, lanes = 1): { width: number; height: number } {
  const last = cardAt(map.rows - 1, Math.max(map.lanes, lanes) - 1);
  return { width: last.x + CARD.width + EDGE, height: last.y + CARD.height + GAP };
}

/** The line that shows a way. One that leads back, or nowhere yet, ends at its sign. */
export function lineOf({ way, lane, back }: MapWay, from: MapScene, to: MapScene | undefined): string {
  const start = cardAt(from.row, from.lane);
  const x = middle(lane);
  const side = start.y + CARD.height / 2;
  const begin =
    way === 'hard' ? `M${start.x + CARD.width} ${side}H${x - BEND}Q${x} ${side} ${x} ${side + BEND}` : `M${x} ${start.y + CARD.height}`;
  if (!to || back) return `${begin}V${signAt(from.row, lane).y}`;
  const end = { x: middle(to.lane), y: cardAt(to.row, 0).y };
  if (end.x === x) return `${begin}V${end.y}`;
  // Down, sideways just above the scene, and into it from above.
  const across = end.y - BEND;
  const turn = Math.sign(end.x - x) * BEND;
  return `${begin}V${across - BEND}Q${x} ${across} ${x + turn} ${across}H${end.x - turn}Q${end.x} ${across} ${end.x} ${end.y}`;
}

/** The nearest scene in a direction. The title page is row -1. Null when there is none. */
export function neighbour(map: Pick<StoryMap, 'scenes'>, id: string | null, [down, side]: readonly [down: number, side: number]): string | null | undefined {
  const all = [{ id: null, row: -1, lane: 0 }, ...map.scenes.map(({ scene, row, lane }) => ({ id: scene.id as string | null, row, lane }))];
  const here = all.find((one) => one.id === id);
  if (!here) return undefined;
  const found = all
    .map((one) => ({ id: one.id, rows: one.row - here.row, lanes: one.lane - here.lane }))
    .filter(({ rows, lanes }) => (down === 0 ? lanes * side > 0 : rows * down > 0))
    .sort((a, b) => Math.abs(a.rows) - Math.abs(b.rows) || Math.abs(a.lanes) - Math.abs(b.lanes));
  return found[0]?.id;
}
