// How big is everything? Capsules lie or stand, tags hang below their picture or beside it,
// and words take one line or two. Every way to share the stage between places and pieces is
// tried, and the one with the biggest pictures and words wins.
import { fitGrid, type Grid, type Size, type StageHalf, type StagePlan } from '@zero1/engine-sdk';
import type { DragConfig } from './logic.ts';

/** Room for something that is written, and the size of its letters. */
export interface Text extends Size {
  letters: number;
}

/** What a place is made of. All numbers are pixels. */
export interface Inside {
  /** The hollow, which has the size of a piece. */
  tile: Size;
  /** The wood around it. */
  rim: number;
  /** The name below a picture, or the word on a tag. */
  text?: Text;
  tag?: Size;
}

/** One way to build a place. */
interface Look {
  /** Picture beside picture, or picture beside word. Otherwise one stands above the other. */
  lying: boolean;
  /** How much a place takes of the room that it could have. */
  place(cell: Size): Size;
  /** `places` is how they are arranged, and the size of one. */
  inside(places: Grid): Inside;
}

type Half = Required<Pick<StageHalf, 'aspect' | 'max' | 'cols'>>;

/** What `StageLayout` has to be told, and what to put into every place. */
export interface Plan extends Pick<Look, 'lying' | 'inside'>, Pick<StagePlan, 'direction'> {
  places: Half;
  pieces: Half;
  /** The name below a picture that waits in the tray, if there are names. */
  text?: Text;
}

export interface Question {
  mode: DragConfig['mode'];
  /** Size of the stage. */
  room: Size;
  scale: number;
  places: number;
  pieces: number;
  /** Names should be written below the pictures. Where they cannot be read anyway, the pictures get their room. */
  named: boolean;
  /** From `settingsOf`, for everything that is written. */
  settings: readonly Setting[];
}

const down = ({ width, height }: Size): Size => ({ width: Math.floor(width), height: Math.floor(height) });

/* ---------- Words ---------- */

/** The room that the longest word takes on one line or on two, measured in the size of its letters. */
export interface Setting extends Size {
  /** The width of the shortest one. */
  least: number;
}

/** Widths are measured for letters of this size and divided by it. */
const SAMPLE = 100;
let pen: CanvasRenderingContext2D | null | undefined;

function widthOf(word: string, font: string): number {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return word.length * 0.6;
  pen.font = `600 ${SAMPLE}px ${font}`;
  // Nothing may touch the edge.
  return (pen.measureText(word).width / SAMPLE) * 1.03;
}

/** Settings on one line, and on two when every word is broken in its best place. */
export function settingsOf(words: readonly string[], font: string, lineHeight: number): Setting[] {
  if (words.length === 0) return [{ width: 0, least: 0, height: 0 }];
  const best = words.map((word) => {
    const whole = widthOf(word, font);
    const broken = [...word.matchAll(/[ -]/g)].map(({ index }) => Math.max(widthOf(word.slice(0, index + 1).trim(), font), widthOf(word.slice(index + 1), font)));
    return [whole, Math.min(whole, ...broken)];
  });
  return [0, 1].map((i) => {
    const widths = best.map((each) => each[i]!);
    return { width: Math.max(...widths), least: Math.min(...widths), height: (i + 1) * lineHeight };
  });
}

/** Letters below this size are hard to read. */
const READABLE = 18;

const lettersIn = (room: Size, setting: Setting) => Math.min(room.width / setting.width, room.height / setting.height);

/** The name on a tile. It gets the height that it needs, and the picture the rest. A name that is too long is written smaller than the others. */
function nameOn({ width, height }: Size, setting: Setting): Text {
  const side = Math.min(width, height);
  const room = width - side * 0.12;
  const letters = Math.min(room / setting.least, Math.max(READABLE, side * 0.17));
  return { width: room, height: Math.ceil(letters * setting.height), letters };
}

/** Tags have round ends and a thick lower edge, and a line needs some air. Measured in heights of a tag. */
const [ENDS, AIR] = [0.28, 0.8];

function wordOn({ width, height }: Size, setting: Setting, biggest: number): Text {
  const room = down({ width: width - height * ENDS, height: height * AIR });
  return { ...room, letters: Math.min(lettersIn(room, setting), biggest) };
}

/* ---------- Looks ---------- */

/** The edge of wood around a hollow, measured in the shorter side of a piece. */
const RIM = 0.08;
/** The lower edge of wood, measured in rims. The styles use it as well. */
export const LIP = 0.6;
/** What a tag hangs from, measured in sides of its frame. */
const STRAP = 0.1;

/** All hollows in one board, which takes the room of the places and half of the gap around them. */
const inBoard = (aspect: number, max: number): Look => ({
  lying: false,
  place: (cell) => {
    const width = Math.min(cell.width, cell.height * aspect, max);
    return down({ width, height: width / aspect });
  },
  inside: ({ cols, rows, width, height, gap }) => {
    const rim = Math.min(width, height) * RIM;
    const side = Math.min((cols * (width + gap) - (cols + 1) * rim) / cols, ((rows * (height + gap) - (rows + 1 + LIP) * rim) / rows) * aspect);
    return { tile: down({ width: side, height: side / aspect }), rim };
  },
});

/** Two pictures in one capsule. */
function inCapsule(aspect: number, lying: boolean, max: number): Look {
  const rim = RIM * Math.min(aspect, 1);
  // Measured in heights of a picture. The lip belongs to the capsule, so that it does not touch its neighbours.
  const [width, height] = lying ? [2 * aspect + 3 * rim, 1 + (2 + LIP) * rim] : [aspect + 2 * rim, 2 + (3 + LIP) * rim];
  return {
    lying,
    place: (cell) => {
      const unit = Math.min(cell.width / width, cell.height / height, max / Math.max(aspect, 1));
      return down({ width: width * unit, height: height * unit });
    },
    inside: (place) => {
      const unit = Math.min(place.width / width, place.height / height);
      return { tile: down({ width: aspect * unit, height: unit }), rim: rim * unit };
    },
  };
}

/** A square frame with a hollow. */
function frame(side: number): Inside {
  const tile = side / (1 + (2 + LIP) * RIM);
  return { tile: down({ width: tile, height: tile }), rim: tile * RIM };
}

/** A tag beside a frame that takes some share of the height. */
const tagBeside = (share: number, setting: Setting, max: number): Look => ({
  lying: true,
  place: (cell) => {
    const side = Math.min(cell.height * share, max);
    return down({ width: Math.min(cell.width, side * (1 + STRAP + ENDS + setting.width * 0.43)), height: side });
  },
  inside: ({ width, height: side }) => {
    const across = width - side * (1 + STRAP);
    const biggest = side * 0.42;
    const { letters } = wordOn({ width: across, height: side * 0.96 }, setting, biggest);
    const tag = down({ width: across, height: Math.min(side * 0.96, Math.max(side * 0.5, (letters * setting.height + 1) / AIR)) });
    return { ...frame(side), tag, text: wordOn(tag, setting, biggest) };
  },
});

/** A tag below its frame, with some share of the height for itself. */
const tagBelow = (share: number, setting: Setting, max: number): Look => ({
  lying: false,
  place: (cell) => {
    const side = Math.min(cell.width * 0.96, (cell.height * (1 - share)) / (1 + STRAP), max);
    return down({ width: Math.min(cell.width, side * 1.3), height: (side * (1 + STRAP)) / (1 - share) });
  },
  inside: ({ width, height }) => {
    const side = Math.min(width * 0.96, (height * (1 - share)) / (1 + STRAP));
    const tag = down({ width, height: height - side * (1 + STRAP) });
    return { ...frame(side), tag, text: wordOn(tag, setting, tag.height * 0.62) };
  },
});

function looksFor(mode: DragConfig['mode'], aspect: number, setting: Setting, growth: number): Look[] {
  if (mode === 'shadow') return [inBoard(aspect, 230 * growth)];
  if (mode === 'pairs') return [true, false].map((lying) => inCapsule(aspect, lying, 200 * growth));
  return [
    ...[0.2, 0.25, 0.3, 0.36, 0.42].map((share) => tagBelow(share, setting, 230 * growth)),
    ...[1, 0.9, 0.8, 0.7, 0.6].map((share) => tagBeside(share, setting, 200 * growth)),
  ];
}

/* ---------- The choice ---------- */

/** The shorter side of the picture on a tile, which has some air around it and maybe a name below. */
const pictureOn = ({ width, height }: Size, name?: Text) => Math.min(width - Math.min(width, height) * 0.1, height - Math.min(width, height) * 0.15 - (name?.height ?? 0));

/** How content somebody is with a size, from 0 to 1. The higher the power, the worse it is to have less than enough. */
const contentWith = (size: number, enough: number, ideal: number, power: number) =>
  size < enough ? (0.75 / power) * (Math.max(0, size) / enough) ** power : 0.6 + 0.4 * Math.min(1, (size - enough) / (ideal - enough));

/** What it is worth when there are no names although they were wanted: as much as letters of 10 pixels. */
const NAMELESS = 0.21;

/** Shares of the stage for the places, the same that `StageLayout` tries. */
const SHARES = Array.from({ length: 31 }, (_, i) => 0.2 + i * 0.02);

export function bestPlan({ mode, room, scale, places, pieces, named: wanted, settings }: Question): Plan {
  // As in `StageLayout`, which draws the result.
  const [width, height] = [room.width - 24, room.height - 24];
  const gap = Math.round(Math.min(28, Math.max(10, Math.min(width, height) * 0.028)));
  const growth = scale * Math.max(1, Math.min(width, height) / 640);
  // Nothing gets lost when `StageLayout` rounds down.
  const half = (size: Size, cols: number): Half => ({ cols, aspect: size.width / size.height, max: (size.width + 0.01) / growth });

  const plain = { aspect: 1, named: false };
  // A name below a small picture needs a wider tile, or a higher one when it takes two lines.
  const tiles = wanted ? [...[1, 0.86, 0.74, 1.2, 1.45, 1.75, 2.1].map((aspect) => ({ aspect, named: true })), plain] : [plain];

  let best: Plan | undefined;
  let bestScore = -Infinity;
  for (const setting of settings) {
    for (const { aspect, named } of tiles) {
      const looks = looksFor(mode, aspect, setting, growth);
      for (const direction of ['column', 'row'] as const) {
        for (const share of SHARES) {
          const part = (some: number, inset: number): Size =>
            direction === 'column' ? { width: width - 2 * inset, height: (height - gap) * some - 2 * inset } : { width: (width - gap) * some - 2 * inset, height: height - 2 * inset };
          const tray = fitGrid({ count: pieces, ...part(1 - share, gap), gap, aspect, max: 210 * growth * Math.max(aspect, 1) });
          const table = part(share, 0);
          for (let cols = 1; cols <= places; cols++) {
            const rows = Math.ceil(places / cols);
            // With fewer columns the same rows have more room.
            if (cols > 1 && Math.ceil(places / (cols - 1)) === rows) continue;
            const cell = { width: (table.width - gap * (cols - 1)) / cols, height: (table.height - gap * (rows - 1)) / rows };
            for (const look of looks) {
              const place = look.place(cell);
              const { tile, text } = look.inside({ cols, rows, gap, ...place });
              if (Math.min(tile.width, tray.width) < 1) continue;
              const names = named ? [tile, tray].map((box) => nameOn(box, setting)) : [];
              const marks = [
                ...[tile, tray].map((box, i) => contentWith(pictureOn(box, names[i]), 64, 170 * growth, 1.5)),
                ...names.map(({ letters, width }) => contentWith(Math.min(letters, width / setting.width), READABLE, 34 * growth, 1.5)),
                ...(wanted && !named ? [NAMELESS, NAMELESS] : []),
                // On a tag the word is what it is all about.
                ...(text ? [contentWith(text.letters, READABLE, 34 * growth, 3)] : []),
              ];
              // Rows look best when they are full. A piece should be as big as its hollow, and rather grow when it lands than shrink.
              const shrinks = Math.log(tray.width / tile.width);
              const untidy = (0.04 * (cols * rows - places)) / cols + shrinks * (shrinks > 0 ? 0.14 : -0.05);
              // The harmonic mean: a game is about as playable as its smallest part, but not at any price.
              const score = marks.length / marks.reduce((sum, mark) => sum + 1 / mark, 0) - untidy;
              if (score <= bestScore + 0.002) continue;
              bestScore = score;
              const inside = named ? (grid: Grid) => withName(look.inside(grid), setting) : look.inside;
              best = { lying: look.lying, inside, direction, places: half(place, cols), pieces: half(tray, tray.cols), text: names[1] };
            }
          }
        }
      }
    }
  }
  return best!;
}

const withName = (inside: Inside, setting: Setting): Inside => ({ ...inside, text: nameOn(inside.tile, setting) });
