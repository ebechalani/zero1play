// Where the beads hang. A string that is too long for one line winds down like a snake, so that
// the beads stay big. All numbers are pixels, unless they are called a share of a bead.
import type { Size } from '@zero1/engine-sdk';

export interface Point {
  x: number;
  y: number;
}

/** Shares of a bead: between two beads of a row, between two rows, and beyond the outer beads for the ends and bends. */
const BETWEEN = 0.2;
const ROWS = 0.3;
const END = 0.44;
/** How far a bend of the string reaches from the middle of the beads. */
const BEND = 0.69;
/** The least that a string hangs through, and room above it for whatever goes around the beads. */
const SAG = 0.08;
const RIM = 0.05;

/** The widest bead on a usual tablet or school computer, and the height of the stage there. */
const USUAL_BEAD = 190;
const USUAL_STAGE = 640;
/** One line is the easiest to read. Every further one has to make the beads this much bigger, and lines of three even more. */
const WORTH = 1.4;
const WORTH_SHORT = 1.35;
const MOST_ROWS = 3;
/** Two beads beside each other are not a row. */
const SHORTEST = 3;
/** From this size on, small eyes see everything in a picture. Below it, every pixel counts more. */
const COMFORTABLE = 100;

/** Room for the words below the beads. */
export interface WordWish {
  /** Height of a label, without the part that lies on the bead. */
  height: number;
  /** Width of the word below each choice. */
  choices: readonly number[];
  /** Width of the widest word on the string. Zero when the words are only written below the choices. */
  cell: number;
}

interface TableWish {
  /** Beads on the string, and beads to choose from. */
  cells: number;
  choices: number;
  /** Bigger pieces for a whiteboard. */
  scale: number;
  words?: WordWish;
}

export interface TablePlan {
  bead: number;
  rows: number;
  choice: number;
  /** How many choices lie beside each other. */
  perShelf: number;
  /** Space between two choices, and around them. */
  gap: number;
  /** Height of the words below the beads on the string. */
  word: number;
  /** Room that is left, for a string that hangs more loosely. */
  spare: number;
  /** How good it is, to compare it with others. */
  score: number;
}

const NO_WORDS: WordWish = { height: 0, choices: [], cell: 0 };

const worth = (size: number) => (size < COMFORTABLE ? size ** 3 / COMFORTABLE ** 2 : size);

/** Shares the stage between the string and the choices below it, so that all beads are as big as possible. */
export function planTable({ width, height }: Size, wish: TableWish): TablePlan | null {
  const { cells, choices, scale, words = NO_WORDS } = wish;
  // The further away a class sits, the bigger the screen, and the bigger the beads have to be.
  const max = USUAL_BEAD * scale * Math.max(1, Math.min(width, height) / USUAL_STAGE);
  const gap = Math.round(Math.min(26, Math.max(8, Math.min(width, height) * 0.026)));
  const word = words.cell > 0 ? words.height : 0;
  let best: TablePlan | null = null;
  for (let rows = 1; rows <= MOST_ROWS; rows++) {
    const cols = Math.ceil(cells / rows);
    if (cols < SHORTEST || Math.ceil(cells / cols) !== rows) continue;
    const price = (WORTH ** (rows - 1) * (rows > 1 && cols < 4 ? WORTH_SHORT : 1)) ** (1 / scale ** 2);
    const across = Math.min(max, width / (cols + (cols - 1) * BETWEEN + 2 * END));
    // Words that would touch each other are not written below the beads.
    if (words.cell > across * (1 + BETWEEN) - 4) continue;
    for (let shelves = 1; shelves <= choices; shelves++) {
      const perShelf = Math.ceil(choices / shelves);
      if (Math.ceil(choices / perShelf) !== shelves) continue;
      for (let choice = 44; choice <= max * 1.2; choice += 2) {
        if (widthOfShelf(choice, words.choices, choices, perShelf, gap) > width) break;
        const tray = shelves * (choice + words.height) + (shelves + 1) * gap;
        const tall = height - tray - gap - rows * word;
        const lines = rows + (rows - 1) * ROWS + RIM;
        const bead = Math.floor(Math.min(across, tall / (lines + SAG), choice / 0.84));
        if (bead < 24 || choice > bead * 1.3) continue;
        const score = (worth(bead) + (0.3 * worth(Math.min(choice, bead * 1.2))) / 1.12 ** (shelves - 1)) / price;
        if (score > (best?.score ?? 0)) best = { bead, rows, choice, perShelf, gap, word, spare: tall - bead * (lines + SAG), score };
      }
    }
  }
  return best;
}

/** The widest shelf, with the space around it. A long word needs more room than its bead. */
function widthOfShelf(choice: number, words: readonly number[], count: number, perShelf: number, gap: number): number {
  let widest = 0;
  for (let start = 0; start < count; start += perShelf) {
    let sum = gap;
    for (let i = start; i < Math.min(count, start + perShelf); i++) sum += Math.max(choice, words[i] ?? 0) + gap;
    widest = Math.max(widest, sum);
  }
  return widest;
}

/** A place on the string, and the direction in which it runs there, in degrees. */
export interface Place extends Point {
  angle: number;
}

export interface StringShape {
  width: number;
  height: number;
  /** The middle of every bead. */
  spots: (Place & { row: number })[];
  /** Path data from the middle of each bead to the next one. It goes on where the one before has ended. */
  links: string[];
  /** The middle of the string between every two beads. */
  joints: Place[];
  /** Where the string begins, the way to the first bead, and from the last one to the end. */
  start: Place;
  lead: string;
  tail: string;
  end: Place;
}

interface StringOptions {
  cells: number;
  rows: number;
  bead: number;
  /** Room for a word below every row. */
  word?: number;
  /** Room that may be used up for hanging more loosely. */
  spare?: number;
  isRtl: boolean;
}

/** Hangs the beads on a string. It runs in the reading direction, and back again in every second row. */
export function shapeString({ cells, rows, bead, word = 0, spare = 0, isRtl }: StringOptions): StringShape {
  const cols = Math.ceil(cells / rows);
  const pitch = bead * (1 + BETWEEN);
  const width = pitch * (cols - 1) + bead * (1 + 2 * END);
  const loose = spare / rows;
  const sag = Math.min(bead * (rows === 1 ? 0.4 : 0.14), bead * SAG + loose * 0.4);
  const line = bead * (1 + ROWS) + word + (rows === 1 ? 0 : Math.min(bead * 0.16, loose * 0.4));
  const middle = width / 2;
  const half = Math.max(pitch, middle - bead * (0.5 + END));

  /** The string hangs like a flat bow, and all rows hang alike. */
  const yAt = (x: number, row: number) => bead * (0.5 + RIM) + row * line + sag * (1 - ((x - middle) / half) ** 2);
  const slopeAt = (x: number) => (-2 * sag * (x - middle)) / half ** 2;
  const at = (x: number, y: number) => `${(isRtl ? width - x : x).toFixed(2)} ${y.toFixed(2)}`;
  const place = (x: number, y: number, dx: number, dy: number): Place => ({
    x: isRtl ? width - x : x,
    y,
    angle: (Math.atan2(dy, isRtl ? -dx : dx) * 180) / Math.PI,
  });

  const beads = Array.from({ length: cells }, (_, i) => {
    const row = Math.floor(i / cols);
    const heading = row % 2 === 0 ? 1 : -1;
    const col = heading === 1 ? i % cols : cols - 1 - (i % cols);
    const x = bead * (0.5 + END) + col * pitch;
    return { x, y: yAt(x, row), row, heading };
  });

  /** Along a row, from one place to another. A flat bow is exactly this curve. */
  const along = (from: number, to: number, row: number) => {
    const between = (from + to) / 2;
    return {
      path: `Q${at(between, yAt(from, row) + (slopeAt(from) * (to - from)) / 2)} ${at(to, yAt(to, row))}`,
      joint: place(between, yAt(between, row), to - from, yAt(to, row) - yAt(from, row)),
    };
  };
  /** Around the corner, from the end of a row to the beginning of the next one. */
  const around = (from: (typeof beads)[number], to: (typeof beads)[number]) => {
    // A curve of this kind comes as close as three quarters to its control points.
    const reach = (from.heading * bead * BEND) / 0.75;
    const rise = slopeAt(from.x) * reach;
    return {
      path: `C${at(from.x + reach, from.y + rise)} ${at(to.x + reach, to.y + rise)} ${at(to.x, to.y)}`,
      joint: place(from.x + reach * 0.75, (from.y + to.y) / 2 + rise * 0.75, 0, 1),
    };
  };
  const links = beads.slice(1).map((to, i) => (to.row === beads[i].row ? along(beads[i].x, to.x, to.row) : around(beads[i], to)));

  const [first, last] = [beads[0], beads[cells - 1]];
  const [startX, endX] = [first.x - bead * 0.74, last.x + last.heading * bead * 0.78];
  const lead = along(startX, first.x, 0);
  const tail = along(last.x, endX, last.row);
  return {
    width,
    height: bead * (1 + RIM) + (rows - 1) * line + sag + word,
    spots: beads.map(({ x, y, row, heading }) => ({ ...place(x, y, heading, slopeAt(x) * heading), row })),
    links: links.map(({ path }) => path),
    joints: links.map(({ joint }) => joint),
    start: place(startX, yAt(startX, 0), 1, slopeAt(startX)),
    lead: lead.path,
    tail: tail.path,
    end: place(endX, yAt(endX, last.row), last.heading, slopeAt(endX) * last.heading),
  };
}

/** Path data for an arrow that points to the right, on a small bead with a radius of 1. */
export const ARROW = 'M-0.23 -0.46L0.23 0L-0.23 0.46';

const startAt = ({ x, y }: Point) => `M${x.toFixed(2)} ${y.toFixed(2)}`;

/** Path data for the whole string. */
export const wholeString = ({ start, lead, links, tail }: StringShape) => [startAt(start), lead, ...links, tail].join(' ');

/** Path data for a band around the beads from one to another: a wide one in every row, and a narrow one that follows the string around the bends. */
export function bandAround({ spots, links }: StringShape, from: number, to: number) {
  return {
    // Without a length, a bead that is alone in its row would get no band.
    wide: spots.slice(from, to + 1).map((spot, i) => (i > 0 && spot.row === spots[from + i - 1].row ? links[from + i - 1] : `${startAt(spot)}l0 0`)).join(''),
    narrow: startAt(spots[from]) + links.slice(from, to).join(''),
  };
}
