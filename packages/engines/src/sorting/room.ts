// How big is everything? The baskets are above and the shelf is below, close to the hands, on every
// screen. Every way to share the stage between them is tried, and the one with the biggest
// baskets, pictures and words wins. All numbers are pixels.
import type { Grid, Size } from '@zero1/engine-sdk';
import { fitGrid, gridHeight, growthOf } from '@zero1/engine-sdk/layout/fitGrid.ts';
import { clamp } from '../kit/pictures.ts';
import { basketShape, HEIGHT, spotsIn } from './shape.ts';

/** The room that the longest of some names takes on one line and on two, measured in the size of its letters. */
export interface Setting extends Size {
  /** The width of the shortest one. */
  least: number;
}

/** What hangs on a basket: a round picture, or a loudspeaker when there is none, and a plate with the name beside it or below it. */
export interface Tag {
  lying: boolean;
  /** Diameter of the picture. */
  picture: number;
  /** Room for the words on the plate, and the size of their letters. */
  text: Size | null;
  letters: number;
}

/** The things that do not fit on the shelf wait in a line. */
export interface Line {
  /** Beside the shelf or below it. */
  beside: boolean;
  size: number;
  /** From one to the next. They cover each other when there are many. */
  step: number;
  /** So many can be told apart. Whoever comes after them hides behind the last one. */
  seen: number;
  /** What the line may take along the way. */
  length: number;
}

export interface Room {
  /** Between the edge of the shelf and what lies on it. */
  padding: number;
  /** Width of a basket divided by its height. */
  aspect: number;
  baskets: Grid;
  tag: Tag;
  /** How far the baskets have to go down to be in the middle of the stage. They do so in the end, when the shelf is empty. */
  down: number;
  shelf: Grid;
  /** The name below a picture on the shelf, if there are names. */
  name: { height: number; letters: number } | null;
  line: Line | null;
}

export interface Wishes {
  stage: Size;
  scale: number;
  baskets: number;
  /** What the fullest basket has to hold in the end. */
  fullest: number;
  pieces: number;
  /** One big thing at a time, for the youngest. */
  single: boolean;
  /** Null when no basket has a name. */
  tagNames: readonly Setting[] | null;
  /** Null when no names are shown below the pictures. */
  names: readonly Setting[] | null;
}

/* ---------- What is good ---------- */

/** Letters below this size are hard to read, and smaller things are hard to hit. */
const READABLE = 18;
const TOUCHABLE = 68;

/** How content somebody is with a size, from 0 to 1. The higher the power, the worse it is to have less than enough. */
const contentWith = (size: number, enough: number, ideal: number, power = 1.5) =>
  size < enough ? 0.5 * (Math.max(0, size) / enough) ** power : 0.6 + 0.4 * Math.min(1, (size - enough) / (ideal - enough)) ** 0.7;

/** Names below pictures help, but bigger letters are not worth fewer pictures. */
const readable = (letters: number, ideal: number) => (letters < READABLE ? contentWith(letters, READABLE, ideal, 8) : 0.85 + 0.15 * Math.min(1, (letters - READABLE) / (ideal - READABLE)));

/** The harmonic mean: one bad thing spoils it, however good the others are. */
const together = (...shares: number[]) => shares.length / shares.reduce((sum, share) => sum + 1 / Math.max(share, 0.001), 0);

interface Valued<T> {
  value: number;
  it: T;
}
function bestOf<T>(candidates: Iterable<Valued<T>>): Valued<T> | null {
  let best: Valued<T> | null = null;
  for (const candidate of candidates) if (!best || candidate.value > best.value) best = candidate;
  return best;
}

/* ---------- Baskets ---------- */

/** The widths of a basket, divided by its height. Only a few, because each one has drawings of its own. */
const ASPECTS = [1, 1.1, 1.2, 1.35, 1.5, 1.7];

/** The styles use the same: how far a plate goes below the picture, and the air around its words. */
export const TAG = { under: 0.5, beside: 0.1, end: 0.2, below: 0.16, air: 1.22 };

function* tagsFor({ width, height }: Size, aspect: number, tagNames: Wishes['tagNames'], growth: number): Generator<Valued<Tag>> {
  const unit = height / HEIGHT;
  const { y, ry, rim } = basketShape(aspect);
  /** Below the rim, and with a part of the rim. */
  const [wall, front] = [(HEIGHT - 2 - y - ry - rim * 0.4) * unit, (HEIGHT - 2 - y - ry + rim * 0.2) * unit];
  const across = width * 0.98;
  /** `high` is what the tag covers of the wall. The basket should be seen as well. */
  const good = (letters: number, picture: number, high: number) =>
    together(contentWith(letters, READABLE, 30 * growth, 8), contentWith(picture, 34, 64 * growth), 1 - (0.5 * high) / front);
  if (!tagNames) {
    const picture = Math.min(front, across * 0.6);
    yield { value: contentWith(picture, 34, 84 * growth), it: { lying: false, picture, text: null, letters: 0 } };
    return;
  }
  for (const setting of tagNames) {
    /** Letters that fit, and those of the shortest name if the longest one would be too small to read. */
    const lettersIn = (room: Size, biggest: number) => {
      const fit = (wide: number) => Math.min(room.width / wide, room.height / setting.height, biggest);
      return { fitting: fit(setting.width), letters: Math.max(fit(setting.width), Math.min(READABLE, fit(setting.least))) };
    };
    for (const share of [0.45, 0.55, 0.65, 0.75, 0.87, 1]) {
      const picture = wall * share;
      // A long name on two lines may need a plate that is higher than the picture.
      for (const plate of [picture * 1.07, front * 0.85, front * 1.08]) {
        if (plate < picture) continue;
        const text = { width: across - picture * (1 + TAG.beside + TAG.end), height: plate / TAG.air };
        const { fitting, letters } = lettersIn(text, Math.max(READABLE, picture * 0.5));
        yield { value: good(fitting, picture, plate), it: { lying: true, picture, text, letters } };
      }
    }
    for (const [share, all] of [[0.3, 1], [0.36, 1], [0.42, 1], [0.5, 1], [0.36, 0.85]]) {
      const plate = front * share;
      const text = { width: across - plate * 0.7, height: plate / TAG.air };
      const { fitting, letters } = lettersIn(text, 40 * growth);
      const picture = Math.min((front * all - plate) / (1 - TAG.below), across * 0.5);
      yield { value: good(fitting, picture, plate + picture * (1 - TAG.below)), it: { lying: false, picture, text, letters } };
    }
  }
}

type Baskets = Pick<Room, 'baskets' | 'aspect' | 'tag'>;

/** `things` is how big things are in a basket of each aspect. */
function* basketsFor(box: Size, { baskets: count, tagNames }: Wishes, things: readonly number[], gap: number, growth: number): Generator<Valued<Baskets>> {
  let best = 0;
  for (let cols = 1; cols <= count; cols++) {
    for (const [i, aspect] of ASPECTS.entries()) {
      const baskets = fitGrid({ count, ...box, gap, aspect, max: 340 * growth, cols });
      if (baskets.cols === 0) continue;
      const size = contentWith(Math.min(baskets.width, baskets.height * 1.25), 120, 320 * growth);
      const thing = contentWith((things[i] * baskets.height) / HEIGHT, 32, 100 * growth);
      // Beside each other they are easier to compare than in a tower.
      const tidy = cols === 1 ? 0.85 : 1;
      // Tags take the longest. Most baskets would lose with the best tag of all.
      if (tidy * together(size, 1, thing) <= best) continue;
      const tag = bestOf(tagsFor(baskets, aspect, tagNames, growth))!;
      const value = tidy * together(size, tag.value, thing);
      best = Math.max(best, value);
      yield { value, it: { baskets, aspect, tag: tag.it } };
    }
  }
}

/* ---------- The shelf ---------- */

/** Nobody misses more pieces than these, as long as others wait. */
const ENOUGH_CHOICE = 6;
/** Where the others wait: in a row beside the shelf, where every one can be seen, on a pile there, or below. `apart` is measured in things. */
const ROW = { beside: true, apart: 1.1 };
const PILE = { beside: true, apart: 0.15 };
const BELOW = { beside: false, apart: 0 };
/** Pixels. Less than this is seen as nothing in a pile. */
const LEAST_STEP = 5;
/** A name below a small picture needs a wider tile. */
const TILES = [1, 0.86, 1.2, 1.45, 1.75, 2.1];

type Shelf = Pick<Room, 'shelf' | 'name' | 'line'>;

function* shelvesFor(box: Size, { pieces, single, names }: Wishes, gap: number, growth: number): Generator<Valued<Shelf>> {
  for (let places = single ? 1 : pieces; places >= 1; places--) {
    const waiting = pieces - places;
    // A shelf with a single place is only right when that is what somebody wanted.
    if (!single && places === 1 && pieces > 1) continue;
    const ways = waiting === 0 ? [BELOW] : single ? [PILE, BELOW, ROW] : [PILE, BELOW];
    for (const way of ways) {
      const { beside, apart } = way;
      const size = waiting > 0 ? Math.round(clamp(Math.min(box.width, box.height) * 0.3, 34, 64 * growth)) : 0;
      const wish = size + Math.min(waiting - 1, 4) * size * apart;
      const taken = waiting > 0 ? (beside ? wish : size) + gap : 0;
      // The one big thing stays in the middle, so there is as much room on its other side.
      const room = beside ? { width: box.width - taken * (single ? 2 : 1), height: box.height } : { width: box.width, height: box.height - taken };
      for (const aspect of names ? TILES : [1]) {
        const shelf = fitGrid({ count: places, ...room, gap, aspect, max: (single ? 210 : 160) * growth * Math.max(1, aspect) });
        if (shelf.cols === 0) continue;
        const side = Math.min(shelf.width, shelf.height);
        const length = beside ? wish : Math.min(box.width, Math.max(shelf.cols * (shelf.width + gap) - gap, size * 6));
        const seen = Math.min(waiting, 1 + Math.floor((length - size) / LEAST_STEP));
        const line = waiting > 0 ? { beside, size, length, seen, step: seen > 1 ? Math.min(size * 1.12, (length - size) / (seen - 1)) : 0 } : null;
        const many = waiting === 0 ? 1 : 0.9 * Math.min(1, places / ENOUGH_CHOICE) ** 0.5;
        // One big thing is choice enough, but it is nice to see what comes after it.
        const few = way === PILE ? 0.75 : 1;
        const choice = single ? few : many;
        if (!names) {
          yield { value: together(contentWith(side, TOUCHABLE, (single ? 200 : 140) * growth, 2), choice), it: { shelf, line, name: null } };
          continue;
        }
        for (const setting of names) {
          const across = shelf.width - side * 0.12;
          const fit = (wide: number) => Math.min(across / wide, Math.max(READABLE, side * 0.17));
          const letters = Math.max(fit(setting.width), Math.min(READABLE, fit(setting.least)));
          const height = Math.ceil(letters * setting.height);
          const picture = Math.min(shelf.width, shelf.height - height) * 1.12;
          yield { value: together(contentWith(picture, TOUCHABLE, 140 * growth, 2), readable(fit(setting.width), 26 * growth), choice), it: { shelf, line, name: { height, letters } } };
        }
      }
    }
  }
}

/* ---------- The choice ---------- */

/** Shares of the stage to try for the baskets. The second look is finer, but only around the best one. */
const SHARES = Array.from({ length: 12 }, (_, i) => 0.3 + i * 0.05);
const FINER = 0.025;

/** Null when the stage is too small for anything. */
export function planRoom(wishes: Wishes): Room | null {
  /** A little air around everything. A small phone has none to spare. */
  const edge = clamp(Math.min(wishes.stage.width, wishes.stage.height) * 0.02, 5, 14);
  const [width, height] = [wishes.stage.width - 2 * edge, wishes.stage.height - 2 * edge];
  const gap = Math.round(clamp(Math.min(width, height) * 0.028, 10, 28));
  // The further away a class stands, the bigger the screen, and the bigger the pieces have to be.
  const growth = wishes.scale * growthOf({ width, height });
  const things = ASPECTS.map((aspect) => spotsIn(basketShape(aspect), wishes.fullest).size);

  /** What is left of the height is shared by the space above, between and below the two. */
  const down = ({ baskets, shelf, line }: Pick<Room, 'baskets' | 'shelf' | 'line'>) => {
    const [above, waiting] = [gridHeight(baskets), line?.size ?? 0];
    const below = 2 * gap + (line?.beside === false ? gridHeight(shelf) + gap + waiting : Math.max(gridHeight(shelf), waiting));
    return (wishes.stage.height - above) / 2 - (wishes.stage.height - above - below) / 3;
  };
  const roomWith = (share: number): Valued<{ share: number; room: Room }>[] => {
    const free = height - gap;
    const baskets = bestOf(basketsFor({ width, height: free * share }, wishes, things, Math.round(gap * 0.7), growth));
    const shelf = bestOf(shelvesFor({ width: width - 2 * gap, height: free * (1 - share) - 2 * gap }, wishes, gap, growth));
    if (!baskets || !shelf) return [];
    const it = { padding: gap, ...baskets.it, ...shelf.it };
    return [{ value: together(baskets.value, shelf.value), it: { share, room: { ...it, down: down(it) } } }];
  };
  const rough = bestOf(SHARES.flatMap(roomWith));
  if (!rough) return null;
  const { share } = rough.it;
  return bestOf([rough, ...roomWith(share - FINER), ...roomWith(share + FINER)])!.it.room;
}
