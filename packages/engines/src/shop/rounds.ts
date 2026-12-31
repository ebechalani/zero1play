import type { Difficulty, PlanContext, Resource, Rng } from '@zero1/core';
import { targetsFor } from '../kit/pictures.ts';
import type { LevelSettings } from './logic.ts';
import { fewestOf, sumOf, SYSTEMS, type Money } from './money.ts';
import { fewestAmong, isNeverStuck, MOST_PIECES } from './ways.ts';

export interface Good {
  id: string;
  price: number;
}

/** Something is laid on the counter until it makes an amount: money for a price, change, or goods for all the money. */
export interface LayRound {
  task: 'pay' | 'change' | 'spend';
  money: Money;
  /** What costs something. When the whole purse is spent, these are the things to choose from. */
  goods: Good[];
  /** What the friend has paid, or what is in the purse. Empty when the child pays. */
  paid: number[];
  /** What has to be laid down. */
  goal: number;
  /** The pieces of the purse, one by one, or the drawers of a till, which never run out. Empty when goods are laid down. */
  pieces: number[];
  /** The sum so far is shown, and the round ends by itself. Otherwise the child rings the bell. */
  hasSum: boolean;
  /** There is a star for paying with so few pieces, or null. */
  fewest: number | null;
}
/** One thing out of a few. */
export interface PickRound {
  task: 'one' | 'total';
  money: Money;
  goods: Good[];
  /** What is in the purse. Empty when prices are added. */
  paid: number[];
  hasSum: boolean;
  /** Sums to choose from. Empty when a thing is chosen. */
  sums: number[];
  /** The sum, or the place of the thing in the list. */
  answer: number;
}
export type ShopRound = LayRound | PickRound;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/** What the level says, in the smallest unit of its money. */
interface Frame {
  level: LevelSettings;
  difficulty: Difficulty;
  unit: number;
  step: number;
  /** The largest amount of the level. */
  most: number;
  /** All pieces that may appear. */
  values: number[];
}
function frameOf(level: LevelSettings, difficulty: Difficulty): Frame {
  const { unit, steps, values } = SYSTEMS[level.money];
  const step = level.cents && steps ? steps[difficulty] : unit;
  return { level, difficulty, unit, step, most: level.max * unit, values: values.filter((value) => value >= step) };
}

/** The prices of one round. They grow from the first round to the last. */
function span({ most, step }: Frame, index: number, count: number) {
  const share = count > 1 ? index / (count - 1) : 1;
  const top = Math.ceil((most * (0.5 + 0.5 * share)) / step);
  const low = Math.max(2, Math.round(top * 0.3));
  return { low, top: Math.max(low + 1, top) };
}

/** One of those that were not there before, as long as there are any. With cents, whole prices are rare. */
function fresh(rng: Rng, amounts: number[], used: Set<number>, unit: number): number {
  const isNew = amounts.filter((amount) => !used.has(amount));
  const pool = isNew.length > 0 ? isNew : amounts;
  const broken = pool.filter((amount) => amount % unit !== 0);
  const amount = rng.pick(broken.length > 0 ? broken : pool);
  used.add(amount);
  return amount;
}

/** What comes from the kitchen is never expensive, as far as the shop has anything else. */
const CHEAP = ['fruits', 'vegetables', 'food'];
const isCheap = (resource: Resource) => CHEAP.includes(resource.category);
/** So many coins of one, euros or dollars are a lot for an apple. In pounds everything costs thousands. */
const DEAR = 12;
const mayCost = (resource: Resource, price: number, money: Money) => money === 'lira' || price <= DEAR * SYSTEMS[money].unit || !isCheap(resource);

/** A thing for every price. All of them come up equally often, and in the order of the teacher when there is one. */
function goodsFor({ rng, rules }: PlanContext, goods: Resource[], prices: number[], money: Money): Resource[] {
  if (!rules.shuffle) return targetsFor(rng, goods, prices.length, false);
  const line = targetsFor(rng, goods, prices.length * 2 + goods.length);
  return prices.map((price) => {
    const place = line.findIndex((good) => mayCost(good, price, money));
    return line.splice(Math.max(0, place), 1)[0];
  });
}

/** Pieces for this price, a few more, and a second way to pay. Null when there is no fair purse for it. */
function fillPurse(rng: Rng, price: number, { level, values }: Frame): number[] | null {
  const small = values.filter((value) => value <= Math.max(price, values[1] ?? 0));
  const once = (hasParts: boolean) => {
    const purse = fewestOf(values, price)!;
    const [large] = purse;
    // The largest piece once more, in smaller ones: whoever has no other idea can still pay, and there is something to think about.
    const parts = hasParts && fewestOf(values.filter((value) => value < large), large);
    if (parts && purse.length + parts.length <= level.pieces) purse.push(...parts);
    while (purse.length < level.pieces) {
      const next = rng.pick(small);
      // Rather many different ones than a heap of the same.
      if (purse.filter((value) => value === next).length < 3 || rng.next() < 0.2) purse.push(next);
    }
    return purse;
  };
  const isSmall = small.length <= 3;
  for (let i = 0; i < 80; i++) {
    const purse = once(i < 20);
    // Where a piece that is too much goes home by itself, nobody should end in a blind alley at the first level.
    if (isSmall && level.hasSum && !isNeverStuck(purse, price)) continue;
    return isSmall ? purse.sort((a, b) => b - a) : rng.shuffle(purse);
  }
  return null;
}

/** So many pieces make an amount at least, as far as there are such amounts. At level 3 somebody has to think. */
const fewestSteps = ({ difficulty }: Frame) => (difficulty === 3 ? 3 : 2);

/** A round that does not know yet what is sold. */
type Bare = Omit<LayRound, 'goods'> & { price: number };

function planPay(ctx: PlanContext, whole: Frame, count: number): Bare[] {
  const { rng } = ctx;
  // One coin for everything would be no paying at all.
  const frame = { ...whole, values: whole.values.filter((value, i) => i < 2 || value < whole.most) };
  const { level, step, unit, values } = frame;
  /** Prices that were there already, or for which there was no fair purse. */
  const used = new Set<number>();
  const need = Math.ceil(level.pieces / 2) - 1;
  const least = fewestSteps(frame);
  return Array.from({ length: count }, (_, i): Bare => {
    const { low, top } = span(frame, i, count);
    const amounts = range(low, top).map((n) => n * step);
    const waysFrom = (least: number) => amounts.filter((amount) => {
      const { length = 0 } = fewestOf(values, amount) ?? [];
      return length >= least && length <= need;
    });
    const hard = waysFrom(least);
    const ways = hard.some((amount) => !used.has(amount)) ? hard : waysFrom(2);
    // With few pieces and a large money, prices are round.
    const wish = ways.length > 0 ? ways : amounts.filter((amount) => (fewestOf(values, amount) ?? values).length <= level.pieces);
    let [price, pieces] = [0, null as number[] | null];
    for (let tries = 0; tries < 30 && !pieces; tries++) {
      // Rather a price for a single coin than one that was there before.
      price = fresh(rng, wish.some((amount) => !used.has(amount)) ? wish : amounts, used, unit);
      pieces = fillPurse(rng, price, frame);
    }
    pieces ??= fewestOf(values, price)!;
    return { task: 'pay', money: level.money, price, paid: [], goal: price, pieces, hasSum: level.hasSum, fewest: level.few ? fewestAmong(pieces, price)!.length : null };
  });
}

/** What a friend may put down. Play money has nothing that is worth a hundred, so there are two fifties. */
const payments = ({ values, most, level }: Frame): number[][] => [...values.filter((value) => value <= most).map((value) => [value]), ...(level.money === 'play' && most >= 100 ? [[50, 50]] : [])];

function planChange(ctx: PlanContext, frame: Frame, count: number): Bare[] {
  const { rng } = ctx;
  const { level, difficulty, step, unit, values } = frame;
  const used = new Set<number>();
  const need = Math.max(3, Math.ceil(level.pieces / 2));
  const notes = payments(frame);
  return Array.from({ length: count }, (_, i): Bare => {
    const { low, top } = span(frame, i, count);
    /** The next larger piece, as people pay. Two steps larger would be a strange way to pay for a small thing. */
    const paidFor = (price: number) => notes.find((note) => sumOf(note) > price);
    const drawersFor = (paid: number[]) => values.filter((value, k) => value < sumOf(paid) || k < 3);
    const ways = range(low, top - 1)
      .map((n) => n * step)
      .filter((price) => {
        const paid = paidFor(price);
        return paid !== undefined && fewestOf(drawersFor(paid), sumOf(paid) - price)!.length <= need;
      });
    const stepsOf = (price: number) => fewestOf(drawersFor(paidFor(price)!), sumOf(paidFor(price)!) - price)!.length;
    const hard = difficulty === 1 ? [] : ways.filter((price) => !used.has(price) && stepsOf(price) >= fewestSteps(frame));
    const worthCounting = hard.length > 0 ? hard : ways.filter((price) => sumOf(paidFor(price)!) - price > step);
    const price = fresh(rng, worthCounting.length > 0 ? worthCounting : ways, used, unit);
    const paid = paidFor(price)!;
    const goal = sumOf(paid) - price;
    const pieces = drawersFor(paid);
    return { task: 'change', money: level.money, price, paid, goal, pieces, hasSum: level.hasSum, fewest: level.few ? fewestOf(pieces, goal)!.length : null };
  });
}

/** Coins and notes for an amount in a purse. */
const purseFor = ({ values }: Frame, amount: number) => fewestOf(values, amount)!;

/** Different numbers between two others, both included, as far as there are any. */
const some = (rng: Rng, from: number, to: number, count: number, not: number[] = []) => rng.sample(range(from, to).filter((n) => !not.includes(n)), count);

function planOne({ rng }: PlanContext, frame: Frame, goods: Resource[], index: number, count: number): PickRound {
  const { step, level } = frame;
  const { top } = span(frame, index, count);
  const purse = rng.int(Math.max(2, Math.round(top * 0.35)), Math.max(2, Math.round(top * 0.65)));
  const right = rng.int(Math.max(1, Math.ceil(purse * 0.6)), purse);
  const others = some(rng, purse + 1, Math.max(top, purse + goods.length + 1), goods.length - 1);
  const answer = rng.int(0, goods.length - 1);
  const prices = [...others.slice(0, answer), right, ...others.slice(answer)];
  return { task: 'one', money: level.money, goods: goods.map(({ id }, i) => ({ id, price: prices[i] * step })), paid: purseFor(frame, purse * step), hasSum: level.hasSum, sums: [], answer };
}

/** Splits a number into parts that all have something. */
function split(rng: Rng, total: number, parts: number): number[] {
  const cuts = [0, ...some(rng, 1, total - 1, parts - 1).sort((a, b) => a - b), total];
  return cuts.slice(1).map((cut, i) => cut - cuts[i]);
}

function planTotal({ rng }: PlanContext, frame: Frame, goods: Resource[], index: number, count: number): PickRound {
  const { step, unit, level, difficulty } = frame;
  const { top } = span(frame, index, count);
  const parts = difficulty === 3 ? 3 : 2;
  const total = rng.int(Math.max(parts + 1, Math.round(top * 0.5)), Math.max(parts + 1, top));
  const prices = split(rng, total, parts);
  const one = unit / step;
  /** What comes out when somebody slips by one, or forgets to carry the ten. */
  const slips = [...new Set([1, -1, 2, -2, one, -one, ...(total >= 20 * one ? [10 * one, -10 * one] : [])])].map((slip) => total + slip);
  const wrong = rng.shuffle(slips.filter((sum) => sum > Math.max(...prices))).slice(0, difficulty === 1 ? 2 : 3);
  // Next to each other they can be compared.
  const sums = [total, ...wrong].sort((a, b) => a - b).map((sum) => sum * step);
  return { task: 'total', money: level.money, goods: goods.slice(0, parts).map(({ id }, i) => ({ id, price: prices[i] * step })), paid: [], hasSum: level.hasSum, sums, answer: total * step };
}

function planSpend({ rng }: PlanContext, frame: Frame, goods: Resource[], index: number, count: number): LayRound {
  const { step, level, difficulty } = frame;
  const { top } = span(frame, index, count);
  const parts = difficulty === 3 ? rng.int(2, 3) : 2;
  const total = rng.int(Math.max(4, Math.round(top * 0.6)), Math.max(4, top));
  const wanted = split(rng, total, parts);
  // One thing alone never costs all the money, or there would be nothing to add.
  const others = some(rng, 1, Math.max(total, goods.length + parts), goods.length - parts, [...wanted, total]);
  const prices = rng.shuffle([...wanted, ...others]);
  return {
    task: 'spend', money: level.money, goods: goods.slice(0, prices.length).map(({ id }, i) => ({ id, price: prices[i] * step })),
    paid: purseFor(frame, total * step), goal: total * step, pieces: [], hasSum: level.hasSum, fewest: null,
  };
}

/** The prices stay where they are, but the lowest ones belong to what comes from the kitchen. */
function fairPrices(shelf: Resource[], goods: Good[]): Good[] {
  const things = shelf.slice(0, goods.length);
  const line = [...things.filter(isCheap), ...things.filter((thing) => !isCheap(thing))];
  const order = goods.map((_, i) => i).sort((a, b) => goods[a].price - goods[b].price);
  return goods.map(({ price }, i) => ({ id: line[order.indexOf(i)].id, price }));
}

/** A few different things for every round. They come up equally often. */
function shelves({ rng, rules }: PlanContext, goods: Resource[], rounds: number, size: number): Resource[][] {
  const line = targetsFor(rng, goods, rounds * size + goods.length, rules.shuffle);
  return Array.from({ length: rounds }, (_, i) => {
    const shelf: Resource[] = [];
    for (let k = i * size; shelf.length < Math.min(size, goods.length); k = (k + 1) % line.length) if (!shelf.includes(line[k])) shelf.push(line[k]);
    return shelf;
  });
}

export function planShop(mode: 'pay' | 'change' | 'basket', given: LevelSettings, goods: Resource[], ctx: PlanContext): ShopRound[] {
  const { rules, difficulty } = ctx;
  const level = { ...given, pieces: Math.min(given.pieces, MOST_PIECES) };
  const frame = frameOf(level, difficulty);
  const count = rules.rounds ?? level.rounds;
  if (mode === 'basket') {
    // Prices of several things are added in the head, so cents come as halves and quarters at most.
    const easy = { ...frame, step: level.cents && SYSTEMS[level.money].steps ? (level.money === 'dollar' ? 25 : 50) : frame.unit };
    const dear = goods.filter((good) => !isCheap(good));
    const isDear = rules.shuffle && level.money !== 'lira' && level.max > 2 * DEAR && dear.length > level.goods;
    return shelves(ctx, isDear ? dear : goods, count, level.goods).map((shelf, i) => {
      const task = level.tasks[i % level.tasks.length];
      const round = { one: planOne, total: planTotal, spend: planSpend }[task](ctx, easy, shelf, i, count);
      return { ...round, goods: fairPrices(shelf, round.goods) };
    });
  }
  const rounds = (mode === 'pay' ? planPay : planChange)(ctx, frame, count).sort((a, b) => a.price - b.price);
  const sold = goodsFor(ctx, goods, rounds.map(({ price }) => price), level.money);
  return rounds.map(({ price, ...round }, i) => ({ ...round, goods: [{ id: sold[i].id, price }] }));
}
