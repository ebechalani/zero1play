// How the map and the tray share a stage of any shape. All numbers are pixels.
import type { Size } from '@zero1/engine-sdk';
import { PLACES } from './places.ts';
import { closest, viewOf, type View } from './plan.ts';

export interface Frame extends Size {
  /** Pixels for one unit of the map, and what lies in the upper left corner. */
  scale: number;
  x: number;
  y: number;
}

/**
 * Beyond the edge of the world there is only more sea: so much of it may be seen above, and here the map ends
 * below. The ice of Antarctica runs over the lower edge. The other maps end where land may be cut off.
 */
const SEA: Record<string, { above: number; end: number }> = { continents: { above: 120, end: 1028 }, world: { above: 60, end: 960 } };
/** A finger covers as much. */
export const FINGER = 44;
/** The frame of the board. */
export const RIM = 6;

/** As much as possible of the map around the part that matters. A board never grows beyond its map. */
export function frameFor(map: string, view: View, room: Size): Frame {
  const [wide, high] = PLACES[map].size;
  const { above, end } = SEA[map] ?? { above: 0, end: high };
  const scale = Math.min(room.width / view.width, room.height / view.height);
  const width = Math.min(room.width, wide * scale);
  const height = Math.min(room.height, (above + end) * scale);
  const start = (middle: number, size: number, from: number, to: number) => Math.min(to - size, Math.max(from, middle - size / 2));
  return {
    width: Math.floor(width), height: Math.floor(height), scale,
    x: start(view.x + view.width / 2, width / scale, 0, wide), y: start(view.y + view.height / 2, height / scale, -above, end),
  };
}

export type PieceKind = 'land' | 'name' | 'thing' | 'bare';
/** Width of a piece divided by its height, its best width and the smallest one. */
const PIECES: Record<PieceKind, { aspect: number; ideal: number; least: number }> = {
  land: { aspect: 0.84, ideal: 132, least: 66 },
  name: { aspect: 2.9, ideal: 210, least: 104 },
  bare: { aspect: 1, ideal: 128, least: 66 },
  thing: { aspect: 0.86, ideal: 136, least: 66 },
};

export interface Table {
  frame: Frame;
  /** The tray stands beside the map. */
  isSide: boolean;
  /** Room for words above everything. */
  bar: number;
  gap: number;
  tray: { cols: number; width: number; height: number; piece: Size };
}

/** Tries every tray beside and below the map and takes what gives both the most room. */
export function tableFor({ size, map, ids, count, kind, scale, hasBar }: { size: Size; map: string; ids: readonly string[]; count: number; kind: PieceKind; scale: number; hasBar: boolean }): Table {
  const small = Math.min(size.width, size.height);
  const gap = Math.round(Math.min(18, Math.max(8, small * 0.022)));
  const bar = hasBar ? Math.round(Math.min(92, Math.max(50, small * 0.13))) : 0;
  const room = { width: size.width, height: size.height - (bar ? bar + gap : 0) - 8 };
  const view = viewOf(map, ids);
  const { aspect, ideal, least } = PIECES[kind];
  const best = ideal * Math.min(1.5, Math.max(0.8, small / 620)) * scale;
  const pad = gap;
  const near = closest(map, ids);
  let found: { score: number; table: Table } | undefined;
  const consider = (isSide: boolean, cols: number, width: number) => {
    const rows = Math.ceil(count / cols);
    const piece = { width: Math.floor(width), height: Math.floor(width / aspect) };
    const tray = { cols, piece, width: cols * piece.width + (cols - 1) * gap + 2 * pad, height: rows * piece.height + (rows - 1) * gap + 2 * pad };
    if (tray.width > room.width || tray.height > room.height || piece.width < least * 0.8) return;
    const left = isSide ? { width: room.width - tray.width - gap - 2 * RIM, height: room.height - 2 * RIM } : { width: room.width - 2 * RIM, height: room.height - tray.height - gap - 2 * RIM };
    if (left.width < 120 || left.height < 90) return;
    const frame = frameFor(map, view, left);
    const comfort = Math.min(1, width / best);
    const score = frame.scale * (0.35 + 0.65 * comfort) * (width < least ? 0.6 : 1) * (1 - (0.14 * (cols * rows - count)) / cols) * Math.min(1, (near * frame.scale) / FINGER) ** 2;
    if (!found || score > found.score) found = { score, table: { frame, isSide, bar, gap, tray } };
  };
  for (let cols = 1; cols <= Math.min(count, kind === 'name' ? 3 : count); cols++) {
    const rows = Math.ceil(count / cols);
    const [wide, high] = [(room.width - 2 * pad - (cols - 1) * gap) / cols, ((room.height - 2 * pad - (rows - 1) * gap) / rows) * aspect];
    for (const share of [1, 0.88, 0.76, 0.64, 0.54, 0.46]) {
      if (cols <= 3) consider(true, cols, Math.min(high, wide, best * share));
      consider(false, cols, Math.min(wide, high, best * share));
    }
  }
  if (found) return found.table;
  const frame = frameFor(map, view, { width: room.width * 0.6, height: room.height });
  return { frame, isSide: true, bar, gap, tray: { cols: 2, piece: { width: 60, height: Math.round(60 / aspect) }, width: room.width * 0.36, height: room.height } };
}

/** Only a map, for looking and finding. */
export function boardFor(size: Size, map: string, ids: readonly string[]): Pick<Table, 'frame' | 'bar' | 'gap'> {
  const small = Math.min(size.width, size.height);
  const gap = Math.round(Math.min(18, Math.max(8, small * 0.022)));
  const bar = Math.round(Math.min(92, Math.max(52, small * 0.13)));
  return { bar, gap, frame: frameFor(map, viewOf(map, ids), { width: size.width - 2 * RIM, height: size.height - bar - gap - 2 * RIM - 8 }) };
}
