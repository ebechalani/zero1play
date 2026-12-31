// Rounds with our own figures. Every figure is a few plain facts. A round is only taken when nobody can
// find another one that stands out: all traits are looked at, also those that the rule does not speak of.
import type { Rng } from '@zero1/core';
import { loner } from './loner.ts';

export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'pentagon', 'hexagon'] as const;
export type Shape = (typeof SHAPES)[number];
export const COLORS = ['blue', 'yellow', 'red', 'green', 'purple', 'orange', 'pink'] as const;
export type Color = (typeof COLORS)[number];
export const TURNS = ['right', 'left', 'up', 'down'] as const;
export type Turn = (typeof TURNS)[number];

export type Figure =
  /** A little creature with a body in some shape, and maybe a smaller shape on its belly. */
  | { kind: 'toy'; shape: Shape; color: Color; isSmall: boolean; isStriped: boolean; dots: number; inner: Shape | null }
  | { kind: 'fish'; color: Color; isSmall: boolean; isStriped: boolean; turn: Turn }
  /** Spots on the upper and the lower wing of both sides. */
  | { kind: 'butterfly'; color: Color; left: [number, number]; right: [number, number] }
  /** Cubes that hold together, turned by quarters. */
  | { kind: 'blocks'; color: Color; piece: number; turn: number; isMirrored: boolean }
  /** A ladybird with dots on both wings. */
  | { kind: 'beetle'; color: Color; left: number; right: number };

export const RULES = ['shape', 'color', 'size', 'dots', 'turn', 'stripes', 'twin', 'symmetry', 'even', 'corners', 'mirror', 'ten'] as const;
export type Rule = (typeof RULES)[number];
/** From easy to hard. Rules with the same number come in any order. */
const EFFORT: Record<Rule, number> = { shape: 1, color: 1, size: 1, turn: 1, dots: 2, stripes: 2, twin: 3, symmetry: 3, even: 4, corners: 4, mirror: 5, ten: 5 };

export interface FigureRound {
  by: 'rule';
  rule: Rule;
  figures: Figure[];
  odd: number;
}

/** Cubes on a grid. None of them looks the same in a mirror, however it is turned. */
export const PIECES: readonly (readonly [number, number])[][] = [
  [[0, 0], [0, 1], [0, 2], [1, 2]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
];

/** Where the cubes of a piece really lie, from the upper left. */
export function cubesOf({ piece, turn, isMirrored }: { piece: number; turn: number; isMirrored: boolean }): [number, number][] {
  let cubes = PIECES[piece].map(([x, y]): [number, number] => [isMirrored ? -x : x, y]);
  for (let i = 0; i < turn; i++) cubes = cubes.map(([x, y]) => [-y, x]);
  const [left, top] = [Math.min(...cubes.map(([x]) => x)), Math.min(...cubes.map(([, y]) => y))];
  return cubes.map(([x, y]): [number, number] => [x - left, y - top]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

const CORNERS: Record<Shape, number> = { circle: 0, square: 4, triangle: 3, star: 5, heart: 1, pentagon: 5, hexagon: 6 };
export const cornersOf = (shape: Shape) => CORNERS[shape];

type Value = string | number | boolean;
/** Everything that somebody could compare. Figures in one round are always of the same kind. */
export function traitsOf(figure: Figure): Record<string, Value> {
  switch (figure.kind) {
    case 'toy': {
      const { shape, color, isSmall, isStriped, dots, inner } = figure;
      return { shape, color, size: isSmall, stripes: isStriped, dots, even: dots % 2 === 0, inner: inner ?? '', twin: inner === shape, corners: dots > 0 && dots === CORNERS[shape] };
    }
    case 'fish':
      return { color: figure.color, size: figure.isSmall, stripes: figure.isStriped, turn: figure.turn, axis: figure.turn === 'left' || figure.turn === 'right' };
    case 'butterfly': {
      const { color, left, right } = figure;
      const all = [...left, ...right];
      return { color, a: all[0], b: all[1], c: all[2], d: all[3], total: all.reduce((sum, n) => sum + n), symmetry: left[0] === right[0] && left[1] === right[1] };
    }
    case 'blocks':
      return { color: figure.color, piece: figure.piece, mirror: figure.isMirrored, turn: figure.turn };
    case 'beetle':
      return { color: figure.color, left: figure.left, right: figure.right, total: figure.left + figure.right, level: figure.left === figure.right, ten: figure.left + figure.right === 10 };
  }
}

/** What each trait says about who stands out. Traits by which nobody does are left out. */
export function standouts(figures: readonly Figure[]): Record<string, number> {
  const traits = figures.map(traitsOf);
  return Object.fromEntries(Object.keys(traits[0]).flatMap((name) => {
    const who = loner(traits.map((trait) => trait[name]));
    return who === null ? [] : [[name, who]];
  }));
}

const looks = (figure: Figure) => (figure.kind === 'blocks' ? `${figure.color} ${JSON.stringify(cubesOf(figure))}` : JSON.stringify(figure));

/* ---------- Making one ---------- */

const BASIC: readonly Shape[] = ['circle', 'square', 'triangle', 'star', 'heart'];
const POLYGONS: readonly Shape[] = ['triangle', 'square', 'pentagon', 'hexagon'];
/** One of each pair is much lighter than the other, so that also those see it who cannot tell the colours apart. */
const DARK: readonly Color[] = ['blue', 'purple'];
const LIGHT: readonly Color[] = ['yellow', 'orange', 'pink'];
/** Black dots can be seen on these. */
const PALE: readonly Color[] = [...LIGHT, 'green', 'red'];

/** One value for each figure, in a mix where nobody stands out. */
function spread<T extends Value>(rng: Rng, values: readonly T[], count: number): T[] {
  for (;;) {
    const own = rng.sample(values, Math.min(values.length, count));
    const mix = Array.from({ length: count }, (_, i) => own[i] ?? rng.pick(own));
    if (loner(mix) === null) return rng.shuffle(mix);
  }
}

interface Wish {
  rng: Rng;
  count: number;
  /** Other things differ as well. */
  isBusy: boolean;
  /** The second half of a game: the difference gets smaller. */
  isFine: boolean;
}

const same = <T>(value: T, count: number): T[] => Array.from({ length: count }, () => value);
const pair = <T>(rng: Rng, values: readonly T[]): [T, T] => rng.sample(values, 2) as [T, T];
/** The odd one always comes last here. It gets its place in the row later. */
const butOne = <T>([usual, odd]: readonly [T, T], count: number): T[] => [...same(usual, count - 1), odd];

type Toy = Extract<Figure, { kind: 'toy' }>;
type Fish = Extract<Figure, { kind: 'fish' }>;
type Lists<F> = { [K in Exclude<keyof F, 'kind'>]?: F[K][] };

/** Figures whose traits come from lists, one list for each trait. What is not named is the same for all. */
function toys({ rng, count, isBusy }: Wish, own: Lists<Toy>, mixed: readonly ('shape' | 'color' | 'isSmall' | 'isStriped' | 'dots')[]): Toy[] {
  const mixes = {
    shape: spread(rng, BASIC, count), color: spread(rng, COLORS, count), isSmall: spread(rng, [true, false], count),
    isStriped: spread(rng, [true, false], count), dots: spread(rng, [1, 2, 3, 4], count),
  };
  const usual: Toy = { kind: 'toy', shape: rng.pick(BASIC), color: rng.pick(COLORS), isSmall: false, isStriped: false, dots: 0, inner: null };
  const busy = isBusy ? rng.sample(mixed, 2) : [];
  const lists = { ...Object.fromEntries(busy.map((key) => [key, mixes[key]])), ...own };
  return Array.from({ length: count }, (_, i) => ({ ...usual, ...Object.fromEntries(Object.entries(lists).map(([key, list]) => [key, list[i]])) }));
}

const colors = ({ rng, count, isBusy }: Wish) => (isBusy ? spread(rng, COLORS, count) : same(rng.pick(COLORS), count));

const MAKERS: Record<Rule, (wish: Wish) => Figure[]> = {
  shape: (wish) => toys(wish, { shape: butOne(pair(wish.rng, BASIC), wish.count) }, ['color', 'isSmall', 'dots']),
  color: (wish) => {
    const two = [wish.rng.pick(DARK), wish.rng.pick(LIGHT)] as const;
    return toys(wish, { color: butOne(wish.rng.next() < 0.5 ? two : [two[1], two[0]], wish.count) }, ['shape', 'isSmall', 'dots']);
  },
  size: (wish) => toys(wish, { isSmall: butOne(pair(wish.rng, [true, false]), wish.count) }, ['shape', 'color', 'dots']),
  dots: (wish) => {
    const few = wish.rng.int(1, wish.isFine ? 5 : 3);
    const many = few + (wish.isFine ? 1 : wish.rng.int(2, 3));
    return toys(wish, { dots: butOne(wish.rng.next() < 0.5 ? [few, many] : [many, few], wish.count) }, ['shape', 'color', 'isStriped']);
  },
  stripes: (wish) => toys(wish, { isStriped: butOne(pair(wish.rng, [true, false]), wish.count) }, ['shape', 'color', 'isSmall']),
  turn: (wish) => {
    const { rng, count, isBusy } = wish;
    const turns = butOne(isBusy ? pair(rng, TURNS) : pair(rng, ['left', 'right'] as const), count);
    const [color, sizes, stripes] = [colors(wish), isBusy ? spread(rng, [true, false], count) : same(false, count), isBusy ? spread(rng, [true, false], count) : same(false, count)];
    return turns.map((turn, i): Fish => ({ kind: 'fish', turn, color: color[i], isSmall: sizes[i], isStriped: stripes[i] }));
  },
  twin: (wish) => {
    const shape = spread(wish.rng, BASIC, wish.count);
    const odd = shape[wish.count - 1];
    const inner = [...shape.slice(0, -1), wish.rng.pick(BASIC.filter((other) => other !== odd))];
    return toys({ ...wish, isBusy: false }, { shape, inner, color: colors(wish) }, []);
  },
  even: (wish) => {
    const [usual, odd] = wish.rng.next() < 0.5 ? [[2, 4, 6], [3, 5]] : [[1, 3, 5, 7], [2, 4, 6]];
    const dots = [...spread(wish.rng, usual, wish.count - 1), wish.rng.pick(odd)];
    return toys({ ...wish, isBusy: false }, { dots, color: colors(wish), ...(wish.isBusy && { shape: spread(wish.rng, ['circle', 'square', 'hexagon'] as Shape[], wish.count) }) }, []);
  },
  corners: (wish) => {
    const shape = spread(wish.rng, POLYGONS, wish.count);
    const dots = shape.map(cornersOf);
    dots[wish.count - 1] = wish.rng.pick([3, 4, 5, 6].filter((n) => n !== dots[wish.count - 1]));
    return toys({ ...wish, isBusy: false }, { shape, dots, color: colors(wish) }, []);
  },
  symmetry: (wish) => {
    const { rng, count } = wish;
    const color = colors(wish);
    return color.map((own, i): Figure => {
      const left: [number, number] = [rng.int(1, 3), rng.int(1, 3)];
      const right: [number, number] = [...left];
      if (i === count - 1) {
        const at = rng.int(0, 1);
        right[at] = rng.pick([1, 2, 3].filter((n) => n !== right[at]));
      }
      return { kind: 'butterfly', color: own, left, right };
    });
  },
  mirror: (wish) => {
    const { rng, count } = wish;
    const [piece, isMirrored, color] = [rng.int(0, PIECES.length - 1), rng.next() < 0.5, colors(wish)];
    return spread(rng, [0, 1, 2, 3], count).map((turn, i): Figure => ({ kind: 'blocks', color: color[i], piece, turn, isMirrored: i === count - 1 ? !isMirrored : isMirrored }));
  },
  ten: (wish) => {
    const { rng, count, isBusy } = wish;
    const color = isBusy ? spread(rng, PALE, count) : same(rng.pick(PALE), count);
    return color.map((own, i): Figure => {
      const left = rng.int(2, 8);
      const total = i === count - 1 ? rng.pick([9, 11]) : 10;
      return { kind: 'beetle', color: own, left, right: total - left };
    });
  },
};

/** Traits that change together with the rule. By every other trait nobody may stand out at all: the reason has to be clear. */
const ALLIES: Partial<Record<Rule, readonly string[]>> = {
  dots: ['even', 'corners'], turn: ['axis'], shape: ['corners'], symmetry: ['total'], ten: ['total'],
};

export function isFair(rule: Rule, figures: readonly Figure[], odd: number): boolean {
  const found = standouts(figures);
  if (found[rule] !== odd) return false;
  if (Object.entries(found).some(([trait, who]) => who !== odd || (trait !== rule && !ALLIES[rule]?.includes(trait)))) return false;
  // Two that look the same are fine where the rest is the same, too. Where everything is mixed they would seem to be a pair.
  return !['twin', 'even', 'corners', 'symmetry', 'ten', 'mirror'].includes(rule) || new Set(figures.map(looks)).size === figures.length || figures.length > 5;
}

export function makeRound(rule: Rule, wish: Wish): FigureRound {
  const { rng, count } = wish;
  for (;;) {
    const figures = MAKERS[rule](wish);
    if (!isFair(rule, figures, count - 1)) continue;
    const order = rng.shuffle(figures.map((_, i) => i));
    return { by: 'rule', rule, figures: order.map((i) => figures[i]), odd: order.indexOf(count - 1) };
  }
}

/** One rule for each round, and the harder ones later. */
export function planFigures(rng: Rng, rules: readonly Rule[], { rounds, count, isBusy }: { rounds: number; count: number; isBusy: boolean }): FigureRound[] {
  const deck: Rule[] = [];
  while (deck.length < rounds) deck.push(...rng.shuffle(rules));
  const chosen = deck.slice(0, rounds).sort((a, b) => EFFORT[a] - EFFORT[b]);
  return chosen.map((rule, i) => makeRound(rule, { rng, count, isBusy, isFine: isBusy || i >= rounds / 2 }));
}
