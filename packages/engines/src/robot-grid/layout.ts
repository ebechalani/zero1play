// Finds room for the board, the program, the commands and the buttons, so that all of them are as big as possible. Pure functions.
import { isRing, type Bead, type Place } from './program.ts';

export interface Box {
  /** From the side where reading starts. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/* ---------- The board ---------- */

/** Around the tiles, in tiles: the rim of the island, the heads above the first row, the thick lower edge. */
export const RIM = { side: 0.16, top: 0.42, bottom: 0.42 } as const;

export const boardCell = (room: Box, cols: number, rows: number) => Math.min(room.width / (cols + RIM.side * 2), room.height / (rows + RIM.top + RIM.bottom));

/* ---------- The string of beads ---------- */

/** From one bead to the next, in beads. */
export const PITCH = { x: 1.12, y: 1.26 } as const;
/** Around the beads, in beads. */
export const MARGIN = 0.3;

export interface StringFit {
  bead: number;
  perRow: number;
}
/** The shortest rows. With rings they are longer, so that one with two commands is not cut in two. */
const ROW = { plain: 4, rings: 5 } as const;
/** The biggest beads with which this many fit into the room. */
export function fitBeads(room: Box, count: number, max: number, shortest: number): StringFit {
  let best: StringFit = { bead: 0, perRow: 1 };
  for (let perRow = Math.min(count, shortest); perRow <= count; perRow++) {
    const rows = Math.ceil(count / perRow);
    const bead = Math.min(max, room.width / ((perRow - 1) * PITCH.x + 1 + MARGIN * 2), room.height / ((rows - 1) * PITCH.y + 1 + MARGIN * 2));
    // Few long rows are easier to read than many short ones.
    if (bead > best.bead + 0.01) best = { bead, perRow };
  }
  // With beads of this size a row may still have room for more.
  const perRow = Math.max(best.perRow, Math.floor((room.width / best.bead - 1 - MARGIN * 2) / PITCH.x + 1.001));
  return { bead: Math.floor(best.bead), perRow };
}

/** The side of a wheel, in beads. All of them lie on a circle around its middle. */
export const WHEEL = 3.7;
/** The buttons at its lower corners stand out a little. */
const WHEEL_ROOM = 3.95;
const fitWheel = (room: Box, max: number): StringFit => ({ bead: Math.floor(Math.min(max, Math.min(room.width, room.height) / WHEEL_ROOM)), perRow: 1 });

/* ---------- Where every bead goes ---------- */

interface Spot {
  row: number;
  /** Counted in the reading direction. */
  col: number;
}
export type StringCell = Spot &
  (
    | { kind: 'bead'; bead: Bead; ring: string | null }
    | { kind: 'times'; ring: string }
    /** The last place inside a ring, always empty. */
    | { kind: 'inside'; ring: string }
    | { kind: 'free'; number: number }
  );
/** A piece of a ring in one row. */
interface RingPiece {
  ring: string;
  row: number;
  from: number;
  to: number;
  starts: boolean;
  ends: boolean;
}
/** Between two beads: whatever is dropped here goes between them. */
export interface Gap extends Place {
  id: string;
  row: number;
  /** In places of the row, may be halves. */
  from: number;
  to: number;
  /** Where the line between the beads is. */
  line: number;
}
/** The name of a place as a target for beads. */
export const gapId = ({ ring, index }: Place) => `gap:${ring ?? ''}:${index}`;
/** The place that a target stands for. Null: it is the whole string. */
export function placeOfGap(id: string): Place | null {
  const [kind, ring, index] = id.split(':');
  return kind === 'gap' ? { ring: ring || null, index: Number(index) } : null;
}
interface StringPlan {
  cells: StringCell[];
  rings: RingPiece[];
  gaps: Gap[];
  rows: number;
}

/** Puts beads, rings and the empty places behind them into rows. */
function layString(program: readonly Bead[], free: number, perRow: number): StringPlan {
  const cells: StringCell[] = [];
  const rings: RingPiece[] = [];
  const gaps: Gap[] = [];
  let next = 0;
  const spot = (): Spot => {
    const here = { row: Math.floor(next / perRow), col: next % perRow };
    next += 1;
    return here;
  };

  /** The way from one bead to the next, which may be at the start of another row. `past` and `until`: how much of both belongs to it. */
  const gap = (ring: string | null, index: number, before: Spot | null, after: Spot | null, past = 0.5, until = 0.5) => {
    const id = gapId({ ring, index });
    if (before && after && before.row === after.row) gaps.push({ id, ring, index, row: before.row, from: before.col + past, to: after.col + until, line: after.col });
    else {
      if (before) gaps.push({ id, ring, index, row: before.row, from: before.col + past, to: perRow, line: before.col + 1 });
      if (after) gaps.push({ id: before ? `${id}:b` : id, ring, index, row: after.row, from: 0, to: after.col + until, line: after.col });
    }
  };

  let last: Spot | null = null;
  // Neighbours share a bead. The empty place at the end of a ring belongs to the ring alone.
  let past = 0.5;
  program.forEach((bead, index) => {
    if (!isRing(bead)) {
      const here = spot();
      cells.push({ kind: 'bead', bead, ring: null, ...here });
      gap(null, index, last, here, past);
      last = here;
      past = 0.5;
      return;
    }
    // A ring that fits into one row is not cut in two. Its head never stays behind alone.
    const length = bead.body.length + 3;
    const left = perRow - (next % perRow);
    if (left < perRow && (left < 3 || (left < length && length <= perRow))) next += left;
    const head = spot();
    cells.push({ kind: 'bead', bead, ring: null, ...head });
    gap(null, index, last, head, past);
    let before = spot();
    cells.push({ kind: 'times', ring: bead.id, ...before });
    bead.body.forEach((inner, at) => {
      const here = spot();
      cells.push({ kind: 'bead', bead: inner, ring: bead.id, ...here });
      gap(bead.id, at, before, here);
      before = here;
    });
    const end = spot();
    cells.push({ kind: 'inside', ring: bead.id, ...end });
    gap(bead.id, bead.body.length, before, end, 0.5, 1);
    for (let row = head.row; row <= end.row; row++) {
      rings.push({ ring: bead.id, row, from: row === head.row ? head.col : 0, to: row === end.row ? end.col : perRow - 1, starts: row === head.row, ends: row === end.row });
    }
    last = end;
    past = 1;
  });
  for (let number = 0; number < free; number++) {
    const here = spot();
    cells.push({ kind: 'free', number, ...here });
    if (number === 0) gap(null, program.length, last, here, past);
  }
  if (free === 0) gap(null, program.length, last, null, past);
  return { cells, rings, gaps, rows: Math.max(1, Math.ceil(next / perRow)) };
}

/** Places on the string that rings need besides those of their beads: a number, and an empty place inside. */
const RING_EXTRA = 2;

const stringHeight = (rows: number, bead: number) => ((rows - 1) * PITCH.y + 1 + MARGIN * 2) * bead;
export type StringLayout = StringPlan & StringFit;
/** The string as it was planned. With more rings than expected the beads get smaller, so that nothing falls out. */
export function fitString({ string, bead, perRow }: Pick<StagePlan, 'string' | 'bead' | 'perRow'>, program: readonly Bead[], free: number): StringLayout {
  let fit: StringFit = { bead, perRow };
  let laid = layString(program, free, fit.perRow);
  for (let places = laid.cells.length + 1; stringHeight(laid.rows, fit.bead) > string.height + 1 && places < 200; places++) {
    fit = fitBeads(string, places, bead, Math.min(perRow, ROW.rings));
    laid = layString(program, free, fit.perRow);
  }
  return { ...laid, ...fit };
}

/* ---------- Commands and buttons ---------- */

/** A command with the air around it, in commands. */
const PALETTE_PITCH = 1.16;
/** Words below the commands grow with them, but children can only read them from this size on. */
const WORD = { min: 18, share: 0.26 } as const;
/** What the longest word takes, and a line with the air around it, in sizes of its letters. */
const WORD_ROOM = { width: 4.4, height: 1.95 } as const;

interface PaletteFit {
  tile: number;
  cols: number;
}
/** The biggest commands that fit into the room, with or without a word below each of them. */
function fitPalette(room: Box, count: number, words: boolean, max: number): PaletteFit {
  let best: PaletteFit = { tile: 0, cols: 1 };
  for (let cols = 1; cols <= count; cols++) {
    const [column, row] = [room.width / cols, room.height / Math.ceil(count / cols)];
    let tile = Math.min(max, Math.min(column, row) / PALETTE_PITCH);
    if (words) {
      if (column < WORD.min * WORD_ROOM.width) break;
      const grown = row / (PALETTE_PITCH + WORD.share * WORD_ROOM.height);
      tile = Math.min(tile, grown * WORD.share > WORD.min ? grown : (row - WORD.min * WORD_ROOM.height) / PALETTE_PITCH);
    }
    if (tile > best.tile + 0.01) best = { tile, cols };
  }
  return { tile: Math.floor(best.tile), cols: best.cols };
}

/** The room of one command, in pixels, and the size of the letters below it. */
export function commandRoom(tile: number, words: boolean): { width: number; height: number; word: number } {
  const word = words ? Math.max(WORD.min, tile * WORD.share) : 0;
  return { width: Math.max(tile * PALETTE_PITCH, word * WORD_ROOM.width), height: tile * PALETTE_PITCH + word * WORD_ROOM.height, word };
}

/** Play is this much bigger than the buttons beside it. */
export const PLAY = 1.35;
export const BUTTON_GAP = 0.2;
/** The thick lower edge of a button, in buttons. */
export const BUTTON_LIP = 0.13;
type ButtonShape = 'row' | 'stack' | 'column';
interface ButtonFit {
  button: number;
  shape: ButtonShape;
}
const [SMALL, BIG] = [1 + BUTTON_LIP, PLAY * (1 + BUTTON_LIP)];
/** Undo, start again and one step beside each other, and play: in a row, below them, or below each other. */
const BUTTON_SHAPES: Record<ButtonShape, { width: number; height: number }> = {
  row: { width: 3 * (1 + BUTTON_GAP) + PLAY, height: BIG },
  stack: { width: 3 + 2 * BUTTON_GAP, height: SMALL + BUTTON_GAP + BIG },
  column: { width: PLAY, height: 3 * (SMALL + BUTTON_GAP) + BIG },
};
function fitButtons(room: Box, max: number): ButtonFit {
  let best: ButtonFit = { button: 0, shape: 'row' };
  for (const shape of ['row', 'stack', 'column'] as const) {
    const { width, height } = BUTTON_SHAPES[shape];
    const button = Math.min(max, room.width / width, room.height / height);
    if (button > best.button + 0.01) best = { button, shape };
  }
  return { button: Math.floor(best.button), shape: best.shape };
}

/* ---------- Everything ---------- */

interface StageNeed {
  width: number;
  height: number;
  scale: number;
  cols: number;
  rows: number;
  /** Beads and empty places on the string. */
  beads: number;
  /** Some of the beads may be rings. */
  rings: boolean;
  /** Instead of the string there is a wheel. */
  wheel?: boolean;
  /** Commands to choose from. */
  commands: number;
  /** Words below the commands. */
  words: boolean;
}
export interface StagePlan {
  gap: number;
  board: Box;
  cell: number;
  string: Box;
  bead: number;
  perRow: number;
  palette: Box;
  tile: number;
  tileCols: number;
  buttons: Box;
  button: number;
  buttonShape: ButtonShape;
}

/** Sizes that are comfortable for small hands. */
export const COMFORT = { cell: 74, bead: 52, onWheel: 62, tile: 72, button: 56 } as const;
/** So many times the comfortable size is plenty: room for more is better given to another part. */
const PLENTY = 1.5;
/** How much the four parts count, from the smallest to the biggest. The smallest decides, the others break the tie. */
const WEIGHTS = [1, 0.14, 0.08, 0.05];
/** Commands in a row, or like the arrows of a keyboard, and buttons in a row look better. That only counts when everything is big enough. */
const TIDY = { commands: 0.04, buttons: 0.03 } as const;
/** A finger misses smaller buttons, in pixels. Commands and beads have more room around them. */
const TOUCHABLE = 32;
/** Bigger than this is only good for a room full of children. */
const LARGEST = { cell: 128, bead: 72, onWheel: 100, tile: 104, button: 76 } as const;
const GAP = { min: 8, max: 24 } as const;

/** Splits a box. `share` counts from the start, or from the top. */
export const split = (box: Box, share: number, gap: number, down: boolean): [Box, Box] => {
  if (down) {
    const height = Math.round((box.height - gap) * share);
    return [{ ...box, height }, { ...box, y: box.y + height + gap, height: box.height - height - gap }];
  }
  const width = Math.round((box.width - gap) * share);
  return [{ ...box, width }, { ...box, x: box.x + width + gap, width: box.width - width - gap }];
};
export const shares = (from: number, to: number, step: number) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

export function planStage(need: StageNeed): StagePlan {
  const { width, height, scale, cols, rows, rings, commands, words } = need;
  const beads = need.beads + (rings ? RING_EXTRA * 2 : 0);
  const growth = scale * Math.max(1, Math.min(width, height) / 640);
  const max = { cell: LARGEST.cell * growth, bead: (need.wheel ? LARGEST.onWheel : LARGEST.bead) * growth, tile: LARGEST.tile * growth, button: LARGEST.button * growth };
  const gap = Math.round(Math.min(GAP.max, Math.max(GAP.min, Math.min(width, height) * 0.025)));
  const room: Box = { x: 0, y: 0, width, height };

  let best: StagePlan | null = null;
  let bestScore = -Infinity;
  /** The board and the string have their boxes. What is left for the other two? */
  const settle = (board: Box, string: Box) => {
    const cell = Math.min(max.cell, boardCell(board, cols, rows));
    const { bead, perRow } = need.wheel ? fitWheel(string, max.bead) : fitBeads(string, beads, max.bead, rings ? ROW.rings : ROW.plain);
    const ratiosWith = (tile: number, button: number) =>
      [cell / COMFORT.cell, bead / (need.wheel ? COMFORT.onWheel : COMFORT.bead), tile / COMFORT.tile, button / COMFORT.button].map((ratio) => Math.min(ratio, PLENTY * growth)).sort((a, b) => a - b);
    const rate = (ratios: number[]) => ratios.reduce((sum, ratio, i) => sum + ratio * WEIGHTS[i], 0);

    const consider = (palette: Box, buttons: Box) => {
      const { tile, cols: tileCols } = fitPalette(palette, commands, words, max.tile);
      const { button, shape } = fitButtons(buttons, max.button);
      const ratios = ratiosWith(tile, button);
      const tidy = ratios[0] < 1 ? 0 : (tileCols === commands || tileCols === 3 ? TIDY.commands : 0) + (shape === 'row' ? TIDY.buttons : 0);
      const score = rate(ratios) + tidy - (button < TOUCHABLE ? 0.1 : 0);
      if (score <= bestScore) return;
      best = { gap, board, cell, string, bead, perRow, palette, tile, tileCols, buttons, button, buttonShape: shape };
      bestScore = score;
    };
    /** Commands and buttons share a box. */
    const share = (box: Box) => {
      // Not worth a try if it is not good enough even when both of them have the whole box.
      if (rate(ratiosWith(fitPalette(box, commands, words, max.tile).tile, fitButtons(box, max.button).button)) + TIDY.commands + TIDY.buttons <= bestScore) return;
      for (const down of [false, true]) {
        for (const part of shares(0.3, 0.75, 0.05)) consider(...split(box, part, gap, down));
      }
    };
    return { consider, share };
  };

  // The board beside everything else.
  for (const boardShare of shares(0.36, 0.66, 0.03)) {
    const [board, side] = split(room, boardShare, gap, false);
    for (const stringShare of shares(0.25, 0.75, 0.05)) {
      const [string, box] = split(side, stringShare, gap, true);
      settle(board, string).share(box);
    }
  }
  // The board above everything else.
  for (const boardShare of shares(0.34, 0.7, 0.03)) {
    const [board, below] = split(room, boardShare, gap, true);
    for (const stringShare of shares(0.25, 0.75, 0.05)) {
      const [string, box] = split(below, stringShare, gap, true);
      settle(board, string).share(box);
    }
    // Something beside the board as well: the string, or commands and buttons, or only the buttons.
    for (const side of shares(0.5, 0.85, 0.05)) {
      const [beside, box] = split(board, side, gap, false);
      settle(beside, box).share(below);
      settle(beside, below).share(box);
      for (const stringShare of shares(0.3, 0.7, 0.05)) {
        const [string, palette] = split(below, stringShare, gap, true);
        settle(beside, string).consider(palette, box);
      }
    }
  }
  return best!;
}
