// Where everything lies. The toy is the heart of the stage: pictures lie around it, below it or
// beside it, and all of them are as big as possible. Numbers are pixels, measured from the middle
// of the stage, and a spot is the middle of something round.
import type { Size } from '@zero1/engine-sdk';
import { growthOf } from '@zero1/engine-sdk/layout/fitGrid.ts';
import { clamp } from '../kit/pictures.ts';

interface Spot {
  x: number;
  y: number;
}

export interface Plan {
  /** The toy: a ring, and a capsule that hangs on its lower edge. */
  ring: Spot & { size: number };
  foot: Size;
  /** Diameter of the pictures, and where they lie. */
  disc: number;
  spots: Spot[];
}

export interface Wishes extends Size {
  /** Number of pictures. */
  count: number;
  /** For whiteboards, from 1 to 1.6. */
  scale: number;
  dir: 'ltr' | 'rtl';
  /** The smallest capsules that can hold the word, for example on one line and on two. */
  feet: readonly Size[];
  /** What a name below a picture needs, when names are shown. */
  label?: Size;
}

/** The size of the capsule compared with the ring, and how much of it is below the ring. */
const FOOT = { width: 0.82, height: 0.26 };
export const HANG = 0.6;

const footOf = (ring: number, least: Size): Size => ({ width: Math.max(least.width, ring * FOOT.width), height: Math.max(least.height, ring * FOOT.height) });

/* ---------- Formations ---------- */

/** Pictures next to each other. An open row leaves its middle to the toy. */
interface Row {
  count: number;
  isOpen: boolean;
}

interface Formation {
  kind: 'around' | 'below' | 'beside';
  rows: Row[];
}

const full = (count: number): Row => ({ count, isOpen: false });

/** Everything that can be tried. */
function formationsFor(count: number): Formation[] {
  const formations: Formation[] = [];
  for (let sides = 1; sides * 2 <= count; sides++) {
    const open = Array.from({ length: sides }, () => ({ count: 2, isOpen: true }));
    const rest = count - sides * 2;
    formations.push({ kind: 'around', rows: rest > 0 ? [...open, full(rest)] : open });
    if (rest > 1) formations.push({ kind: 'around', rows: [full(Math.floor(rest / 2)), ...open, full(Math.ceil(rest / 2))] });
  }
  for (let rows = 1; rows <= Math.min(count, 4); rows++) {
    // Seven pictures in three rows are two, two and three.
    const packed = Array.from({ length: rows }, (_, i) => full(Math.floor((count + i) / rows)));
    formations.push({ kind: 'below', rows: packed }, { kind: 'beside', rows: packed });
  }
  return formations;
}

/* ---------- How good a plan is ---------- */

/** What is comfortable, and what would be ideal on a tablet. */
const DISC = { least: 40, comfortable: 100, wish: 230 };
const RING = { least: 60, comfortable: 130, wish: 330 };

function contentment(size: number, { comfortable, wish }: typeof DISC, growth: number): number {
  if (size < comfortable) return (0.5 * size) / comfortable;
  return 0.5 + 0.5 * Math.min(1, (size - comfortable) / (wish * growth - comfortable));
}

/** What is harder to see counts most. */
const rate = (disc: number, ring: number) => Math.min(disc, ring) + (disc + ring) * 0.15;
/** Sound travels to all sides, so pictures around the toy are what this game wants to look like. */
const AROUND = 0.04;
/** With the toy at the side everything has to be so much bigger. */
const WORTH_IT = 1.25;
const ease = ({ disc, ring }: Plan) => Math.min(disc / DISC.comfortable, ring.size / RING.comfortable);

/* ---------- The plan ---------- */

/** Null as long as there is no stage, or when names do not fit. */
export function planStage(wishes: Wishes): Plan | null {
  if (wishes.width <= 0 || wishes.height <= 0) return null;
  const formations = formationsFor(wishes.count);
  const middle = bestOf(formations.filter(({ kind }) => kind !== 'beside'), wishes);
  const side = bestOf(formations.filter(({ kind }) => kind === 'beside'), wishes);
  if (middle && side) return ease(side) > ease(middle) * WORTH_IT ? side : middle;
  return middle ?? side ?? (wishes.label ? null : fromFurtherAway(wishes));
}

/** Nobody should have to play in a window this small, but everything has to be somewhere: as on a bigger stage. */
function fromFurtherAway(wishes: Wishes): Plan {
  const ZOOM = 1.5;
  const { ring, foot, disc, spots } = planStage({ ...wishes, width: wishes.width * ZOOM, height: wishes.height * ZOOM })!;
  return {
    ring: { x: ring.x / ZOOM, y: ring.y / ZOOM, size: ring.size / ZOOM },
    foot: { width: foot.width / ZOOM, height: foot.height / ZOOM },
    disc: disc / ZOOM,
    spots: spots.map(({ x, y }) => ({ x: x / ZOOM, y: y / ZOOM })),
  };
}

function bestOf(formations: readonly Formation[], wishes: Wishes): Plan | null {
  const { width, height, scale, dir, feet, label = { width: 0, height: 0 } } = wishes;
  const growth = growthOf(wishes) * scale;
  const gap = clamp(Math.min(width, height) * 0.026, 8, 26);
  let best: Plan | null = null;
  let bestScore = -Infinity;
  for (const formation of formations) {
    const bonus = formation.kind === 'around' ? AROUND : 0;
    for (let disc = DISC.wish * growth; disc > DISC.least; disc *= 0.97) {
      const discsAre = contentment(disc, DISC, growth);
      // However big the toy gets, smaller pictures cannot win any more.
      if (rate(discsAre, 1) + bonus <= bestScore) break;
      const laid = lay(formation, disc, { width, height, gap, label, ringWish: RING.wish * growth });
      if (!laid) continue;
      for (const least of feet) {
        const ring = fitRing(laid, disc, { width, height, gap, label, least, most: RING.wish * growth });
        if (!ring) continue;
        const score = rate(discsAre, contentment(ring.size, RING, growth)) + bonus;
        if (score <= bestScore + 0.004) continue;
        bestScore = score;
        const mirror = ({ x, y }: Spot): Spot => ({ x: dir === 'rtl' ? -x : x, y });
        best = { ring: { ...mirror(ring), size: ring.size }, foot: footOf(ring.size, least), disc, spots: laid.spots.map(mirror) };
      }
    }
  }
  return best;
}

interface Room extends Size {
  gap: number;
  label: Size;
}

/** The spots of a formation, and the line on which the toy may stand. Null when the pictures do not fit. */
function lay({ kind, rows }: Formation, disc: number, { width, height, gap, label, ringWish }: Room & { ringWish: number }): { spots: Spot[]; x: number } | null {
  const cell = { width: Math.max(disc, label.width), height: disc + label.height };
  const pitch = { x: cell.width + gap, y: cell.height + gap };
  const longest = Math.max(...rows.map((row) => row.count));
  const block = { width: longest * pitch.x - gap, height: rows.length * pitch.y - gap };
  if (block.width > width || block.height > height) return null;

  // Around the toy, rows spread over the whole height, and their ends stand one above the other.
  const outer = Math.min((width - cell.width) / 2, Math.max((ringWish + cell.width) / 2 + gap, ((longest - 1) / 2) * pitch.x * 1.2));
  const step = kind === 'around' ? (rows.length > 1 ? (height - cell.height) / (rows.length - 1) : 0) : pitch.y;
  const middle = kind === 'below' ? (height - block.height) / 2 : 0;
  const side = kind === 'beside' ? (width - block.width) / 2 : 0;
  const spots = rows.flatMap(({ count }, i) => {
    const y = middle + (i - (rows.length - 1) / 2) * step - label.height / 2;
    const between = kind === 'around' && count > 1 ? (2 * outer) / (count - 1) : pitch.x;
    return Array.from({ length: count }, (_, j) => ({ x: side + (j - (count - 1) / 2) * between, y }));
  });
  return { spots, x: kind === 'beside' ? -(block.width + gap) / 2 : 0 };
}

/** Is this less than a distance away? Asked so often that `Math.hypot` would be too slow. */
const isNear = (x: number, y: number, distance: number) => x * x + y * y < distance * distance;

/** The biggest ring that touches nothing, and in the middle of its free space. */
function fitRing({ spots, x }: { spots: Spot[]; x: number }, disc: number, { width, height, gap, label, least, most }: Room & { least: Size; most: number }): (Spot & { size: number }) | null {
  const fits = (y: number, size: number) => {
    const foot = footOf(size, least);
    const [top, bottom] = [y + size / 2 - foot.height * (1 - HANG), y + size / 2 + foot.height * HANG];
    if (y - size / 2 < -height / 2 || bottom > height / 2 || Math.max(size, foot.width) / 2 > width / 2 - Math.abs(x)) return false;
    return spots.every((spot) => {
      const across = Math.abs(spot.x - x);
      if (isNear(across, spot.y - y, (size + disc) / 2 + gap)) return false;
      if (isNear(Math.max(0, across - foot.width / 2), Math.max(0, top - spot.y, spot.y - bottom), (disc + gap) / 2)) return false;
      if (label.height === 0) return true;
      // The name begins on the lower edge of the picture.
      const [nameTop, nameBottom] = [spot.y + disc / 2, spot.y + disc / 2 + label.height];
      const beside = Math.max(0, across - label.width / 2);
      if (isNear(beside, Math.max(0, nameTop - y, y - nameBottom), (size + gap) / 2)) return false;
      return beside > foot.width / 2 + gap / 2 || nameTop > bottom + gap / 2 || nameBottom < top - gap / 2;
    });
  };
  /** The biggest ring at this height, up to a few pixels. */
  const biggest = (y: number) => {
    if (!fits(y, RING.least)) return 0;
    if (fits(y, most)) return most;
    let [low, high] = [RING.least, most];
    while (high - low > 2) {
      const size = (low + high) / 2;
      if (fits(y, size)) low = size;
      else high = size;
    }
    return low;
  };
  const STEPS = 32;
  const tried = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS - 0.5) * height).map((y) => ({ x, y, size: biggest(y) }));
  const size = Math.max(...tried.map((ring) => ring.size));
  if (size === 0) return null;
  // There may be several good places, such as above and below a pair of pictures. The one closest to the middle wins.
  const good = tried.filter((ring) => ring.size > size - 3);
  return good.reduce((nearest, ring) => (Math.abs(ring.y) < Math.abs(nearest.y) - 1 ? ring : nearest));
}

/* ---------- The answer ---------- */

/** The toy in the middle of the stage, with the answer in it and its name on the capsule. */
export function planAnswer({ width, height, scale }: Size & { scale: number }, capsules: (letters: number) => readonly Size[]): { ring: number; foot: Size } {
  const growth = growthOf({ width, height }) * scale;
  const letters = clamp(Math.min(width, height) * 0.075, 26, 56 * growth);
  const all = capsules(letters);
  const least = all.find((foot) => foot.width <= Math.min(width, height * 0.95)) ?? all[all.length - 1];
  const ring = Math.max(1, Math.min(width, height - Math.max(least.height, height * FOOT.height * 0.8) * HANG, 560 * growth));
  return { ring, foot: { width: Math.min(width, Math.max(least.width, ring * 0.62)), height: least.height } };
}
