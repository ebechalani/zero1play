// What is asked. Within a level the first rounds are easier than the last ones.
import type { Rng } from '@zero1/core';
import { targetsFor } from '../kit/pictures.ts';
import { isLastOfItsKind, lengthOf, monthOf, pageOf, plus, rankOf, rowsOf, WEEK, weekdayOf, type Day, type FirstDay } from './dates.ts';
import type { Feast } from './feasts.ts';

/* In the order in which they get harder. */
/** `day`: the 14th. `some`: any Tuesday. `nth`: the second Tuesday. `weekday`: which day is the 23rd? `date`: turn the pages to the 8th of March. `far`: turn them, and say which day of the week it is. */
export const FIND_TASKS = ['day', 'some', 'nth', 'date', 'weekday', 'far'] as const;
/** `when`: in nine days. `until`: how many days are left? `ago`: nine days ago. */
export const COUNT_TASKS = ['when', 'until', 'ago'] as const;
/** Three rings to put in order, and two on which steps are counted. */
export const YEAR_TASKS = ['week', 'seasons', 'months', 'month-steps', 'day-steps'] as const;
export type FindTask = (typeof FIND_TASKS)[number];
export type CountTask = (typeof COUNT_TASKS)[number];
export type YearTask = (typeof YEAR_TASKS)[number];

export const EVENTS = ['cake', 'bicycle', 'kite', 'ball', 'suitcase', 'parasol'] as const;
/** A star stands for the special days of a teacher. */
export type EventId = (typeof EVENTS)[number] | 'star';
export interface Occasion {
  event: EventId;
  /** Only for the special days of a teacher. */
  name?: string;
}
export type Mark = Day & Occasion;

/** Pages that can be opened, both included. */
type Pages = [first: number, last: number];

export interface FindRound {
  mode: 'find';
  ask: FindTask;
  /** For `some` one of several right days. */
  goal: Day;
  /** 1 to 4, or 0 for the last one. Only asked for with `nth`. */
  rank: number;
  start: number;
  pages: Pages;
  marks: Mark[];
}
export interface CountRound extends Occasion {
  mode: 'count';
  ask: CountTask;
  today: Day;
  goal: Day;
  days: number;
  pages: Pages;
  /** Only for `until`. */
  choices: number[];
}
export type RingId = 'week' | 'seasons' | 'months';
/** Gaps in a ring, from the top around to the right. */
export interface OrderRound {
  mode: 'order';
  ring: RingId;
  gaps: number[];
  /** What lies in the tray at first. The others follow in the order of the gaps. */
  tray: number[];
}
export interface StepsRound {
  mode: 'steps';
  ring: 'week' | 'months';
  start: number;
  /** Negative for "before". */
  add: number;
  /** Names to choose from. Empty when the answer is touched on the ring. */
  choices: number[];
}
export type YearRound = OrderRound | StepsRound;
export type CalendarRound = FindRound | CountRound | YearRound;

export interface Wish {
  firstDay: FirstDay;
  feasts: Feast[];
  count: number;
  /** Pages to turn. */
  turns: number;
  /** Steps to count. */
  most: number;
  across: boolean;
  gaps: number;
}

const FIRST_YEAR = 2024;
const LAST_YEAR = 2032;
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
/** The seven days begin with the first of the page, the others with January and with winter. */
export const RING_SIZE: Record<RingId, number> = { week: WEEK, seasons: 4, months: 12 };
export const TRAY = 4;

/** Easy tasks come first, and each gets its share of the rounds. */
function inTurn<T extends string>(all: readonly T[], chosen: readonly T[], count: number, weightOf: (task: T) => number = () => 1): T[] {
  const list = all.filter((task) => chosen.includes(task)).flatMap((task) => Array.from({ length: weightOf(task) }, () => task));
  return range(0, count - 1).map((i) => list[Math.floor((i * list.length) / count)]);
}
/** Grows from `low` in the first round to `high` in the last, with a little chance. */
function growing(rng: Rng, i: number, count: number, low: number, high: number): number {
  const at = (share: number) => low + (high - low) * share;
  const from = Math.round(at((i / count) * 0.85));
  return rng.int(Math.min(from, high), Math.min(high, Math.max(from, Math.round(at((i + 1) / count)))));
}

/* ---------- Finding ---------- */

export function planFind(rng: Rng, tasks: readonly FindTask[], { firstDay, feasts, count, turns }: Wish): FindRound[] {
  // One calendar hangs on the wall for the whole game. A page with six weeks has smaller days, so it is only there when somebody leafs through the year.
  const year = rng.int(FIRST_YEAR, LAST_YEAR);
  const all = range(pageOf(year, 0), pageOf(year, 11));
  const starts = targetsFor(rng, all.filter((page) => rowsOf(page, firstDay) <= 5), count);
  const asked = inTurn(FIND_TASKS, tasks, count);
  const seen = new Set<string>();
  return asked.map((ask, i): FindRound => {
    const start = starts[i];
    const isTurning = ask === 'date' || ask === 'far';
    const pages: Pages = isTurning ? [all[0], all[11]] : [start, start];
    // How often this task came up already.
    const nth = asked.slice(0, i).filter((one) => one === ask).length;
    const isEarly = nth === 0;
    const away = isEarly ? 1 : rng.int(Math.min(2, turns), turns);
    const page = isTurning ? rng.pick([start - away, start + away].filter((one) => one >= pages[0] && one <= pages[1])) : start;
    const days = range(1, lengthOf(page)).map((day) => ({ page, day })).filter((day) => fitsTask(ask, day, isEarly));
    const fresh = days.filter((day) => !seen.has(keyOf(ask, day)));
    const goal = rng.pick(fresh.length > 0 ? fresh : days);
    seen.add(keyOf(ask, goal));
    const rank = ask !== 'nth' || rankOf(goal) > 4 || (!isEarly && isLastOfItsKind(goal)) ? 0 : rankOf(goal);
    return { mode: 'find', ask, goal, rank, start, pages, marks: marksOn(rng, range(...pages), goal, feasts) };
  });
}

/** What makes two rounds feel the same. */
const keyOf = (ask: FindTask, day: Day) => (ask === 'some' || ask === 'nth' ? `${ask} ${weekdayOf(day)}` : String(day.day));

function fitsTask(ask: FindTask, day: Day, isEarly: boolean): boolean {
  if (ask === 'day') return isEarly ? day.day <= 10 : day.day > 10;
  // Any day of the column is right. The first one stands for all of them.
  if (ask === 'some') return day.day <= WEEK;
  if (ask === 'nth') return isEarly ? rankOf(day) === 2 || rankOf(day) === 3 : day.day > WEEK;
  return day.day > (isEarly ? 1 : WEEK);
}

/** Two small pictures on every page, and the special days of the teacher. Never on the day that is looked for. */
function marksOn(rng: Rng, pages: number[], goal: Day, feasts: Feast[]): Mark[] {
  return pages.flatMap((page) => {
    const own = feasts.filter(({ month, day }) => month === monthOf(page) && day <= lengthOf(page)).map(({ day, name }): Mark => ({ page, day, event: 'star', name }));
    const free = range(1, lengthOf(page)).filter((day) => !own.some((mark) => mark.day === day) && !(goal.page === page && goal.day === day));
    const events = rng.sample(EVENTS, 2);
    const days = rng.sample(free, 2);
    return [...own.filter((mark, i) => own.findIndex(({ day }) => day === mark.day) === i), ...days.map((day, i): Mark => ({ page, day, event: events[i] }))];
  });
}

/* ---------- Counting ---------- */

export function planCount(rng: Rng, tasks: readonly CountTask[], wish: Wish): CountRound[] {
  const { count, most, across } = wish;
  const asked = inTurn(COUNT_TASKS, tasks, count);
  const events = targetsFor(rng, EVENTS, count);
  const feasts = rng.shuffle(wish.feasts);
  let before = 0;
  return asked.map((ask, i): CountRound => {
    let days = growing(rng, i, count, Math.min(across ? 4 : 1, most), most);
    // The same number twice in a row would be the same way again.
    if (days === before) days = days < most ? days + 1 : Math.max(1, days - 1);
    before = days;
    const way = ask === 'ago' ? -1 : 1;
    const isAcross = across && i >= Math.floor(count / 3);
    const own = feastDay(rng, feasts[i], way * days, isAcross, wish);
    const occasion: Occasion = own ? { event: 'star', name: feasts[i].name } : { event: events[i] };
    const { today, goal } = own ?? anyDay(rng, way * days, isAcross, wish);
    const pages: Pages = today.page === goal.page ? [today.page, today.page] : [today.page - 1, today.page + 1];
    return { mode: 'count', ask, today, goal, days, pages, choices: ask === 'until' ? miscounted(rng, days) : [], ...occasion };
  });
}

interface Span {
  today: Day;
  goal: Day;
}

/** Two days that are so far from each other, on one page or on two pages that follow each other. */
function anyDay(rng: Rng, days: number, isAcross: boolean, { firstDay }: Wish): Span {
  const pages = range(pageOf(FIRST_YEAR, 0), pageOf(LAST_YEAR, 11)).filter((page) => rowsOf(page, firstDay) <= 5);
  const page = rng.pick(pages.filter((one) => lengthOf(one) > Math.abs(days)));
  const spans = range(1, lengthOf(page)).map((day) => ({ today: { page, day }, goal: plus({ page, day }, days) }));
  return rng.pick(spans.filter(({ goal }) => Math.abs(goal.page - page) === (isAcross ? 1 : 0)));
}

/** The special day of a teacher is the goal, when there is a way to it that this level can count. */
function feastDay(rng: Rng, feast: Feast | undefined, days: number, isAcross: boolean, { across }: Wish): Span | null {
  if (!feast) return null;
  const pages = range(FIRST_YEAR, LAST_YEAR).map((year) => pageOf(year, feast.month)).filter((page) => feast.day <= lengthOf(page));
  const goal = { page: rng.pick(pages), day: feast.day };
  const today = plus(goal, -days);
  const turns = Math.abs(today.page - goal.page);
  return turns === 0 || (turns === 1 && (isAcross || across)) ? { today, goal } : null;
}

/** What somebody says who counts today as well, or a week too many. */
function miscounted(rng: Rng, days: number): number[] {
  const near = days > 1 ? rng.shuffle([days + 1, days - 1]) : [days + 1, days + 2];
  const others = days > WEEK ? [near[0], rng.pick([days - WEEK, days + WEEK])] : near;
  return rng.shuffle([days, ...others]);
}

/* ---------- The round year ---------- */

/** Seasons are soon known, months are not. */
const weightOf = (task: YearTask) => (task === 'seasons' ? 1 : 4);

export function planYear(rng: Rng, tasks: readonly YearTask[], { firstDay, count, most, gaps }: Wish): YearRound[] {
  const asked = inTurn(YEAR_TASKS, tasks, count, weightOf);
  return asked.map((ask, i): YearRound => {
    const same = asked.map((one, at) => ({ one, at })).filter(({ one }) => one === ask);
    const [nth, times] = [same.findIndex(({ at }) => at === i), same.length];
    if (ask === 'month-steps' || ask === 'day-steps') return planSteps(rng, ask === 'day-steps' ? 'week' : 'months', { nth, times, most });
    const size = RING_SIZE[ask];
    const many = Math.min(size - 1, growing(rng, nth, times, Math.min(2, gaps), gaps));
    // The first one is always there, so there is a beginning.
    const places = rng.sample(range(1, size - 1), many).sort((a, b) => a - b);
    const items = places.map((place) => (ask === 'week' && firstDay === 'sunday' ? (place + 6) % WEEK : place));
    return { mode: 'order', ring: ask, gaps: items, tray: rng.shuffle(items.slice(0, TRAY)) };
  });
}

/** What lies in the tray. Every piece keeps its place, and the next one takes the place of a piece that has gone. */
export function trayAfter({ tray, gaps }: OrderRound, placed: readonly number[]): (number | undefined)[] {
  const lying: (number | undefined)[] = [...tray];
  const reserve = gaps.slice(tray.length);
  for (const item of placed) lying[lying.indexOf(item)] = reserve.shift();
  return lying;
}

function planSteps(rng: Rng, ring: 'week' | 'months', { nth, times, most }: { nth: number; times: number; most: number }): StepsRound {
  const size = RING_SIZE[ring];
  // Once around the year at most, or a little more than a week.
  const longest = Math.min(most, ring === 'months' ? size - 1 : size + 2);
  let steps = growing(rng, nth, times, Math.min(2, longest), longest);
  // Whole weeks lead back to the same day, and there would be nothing to find.
  if (steps % size === 0) steps -= 1;
  const add = nth > 0 && rng.next() < 0.45 ? -steps : steps;
  const start = rng.int(0, size - 1);
  // The first half is counted on the ring. Later the names have to come out of the head.
  const isBlind = times > 1 && nth >= times / 2;
  return { mode: 'steps', ring, start, add, choices: isBlind ? lostTheWay(rng, start, add, size) : [] };
}

export const around = (index: number, size: number) => ((index % size) + size) % size;
/** Where the steps lead. */
export const endOf = ({ ring, start, add }: StepsRound) => around(start + add, RING_SIZE[ring]);

/** One step too many or too few, or the other way round. */
function lostTheWay(rng: Rng, start: number, add: number, size: number): number[] {
  const answer = around(start + add, size);
  const others = [answer + 1, answer - 1, start - add, answer + 2, answer - 2, answer + 3].map((index) => around(index, size));
  const wrong = [...new Set(others)].filter((index) => index !== answer && index !== start);
  return rng.shuffle([answer, ...wrong.slice(0, 3)]);
}
