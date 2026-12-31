import { createRng, EMPTY_CATALOG, type Difficulty } from '@zero1/core';
import { describe, expect, it } from 'vitest';
import { daysBetween, isLastOfItsKind, isSameDay, lengthOf, monthOf, pageOf, placeOf, plus, rankOf, rowsOf, seasonOf, WEEK, weekdayOf, weekFrom, yearOf, type Day } from './dates.ts';
import { readFeast } from './feasts.ts';
import { calendar, MODES } from './logic.ts';
import { endOf, RING_SIZE, TRAY, trayAfter, type CalendarRound, type CountRound, type FindRound, type OrderRound, type StepsRound } from './rounds.ts';
import { hubUnit, planRingRoom } from './ring.ts';

const RULES = { rounds: null, timeLimitSec: null, attemptsPerRound: null, hints: true, shuffle: true, scoring: 'stars' as const, passAccuracy: 0.6 };
const plan = (config: object, difficulty: Difficulty, seed: number, rounds: number | null = null) =>
  calendar.plan(calendar.schema.parse(config), { lang: 'en', numerals: 'western', difficulty, rules: { ...RULES, rounds }, rng: createRng(seed), catalog: EMPTY_CATALOG, resource: () => undefined });
const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3] as const;
/** Every round of a mode, on all levels, for both kinds of weeks. */
const all = <R extends CalendarRound>(config: object) =>
  SEEDS.flatMap((seed) => LEVELS.flatMap((level) => (['monday', 'sunday'] as const).flatMap((firstDay) => (plan({ ...config, firstDay }, level, seed) as R[]).map((round) => ({ round, level, firstDay })))));

/** A second opinion, from the calendar that every computer has. */
const real = ({ page, day }: Day) => new Date(Date.UTC(yearOf(page), monthOf(page), day));

describe('the calendar', () => {
  it('knows every day from 2024 to 2032', () => {
    for (let page = pageOf(2024, 0); page <= pageOf(2032, 11); page++) {
      expect(lengthOf(page)).toBe(new Date(Date.UTC(yearOf(page), monthOf(page) + 1, 0)).getUTCDate());
      for (let day = 1; day <= lengthOf(page); day++) expect(weekdayOf({ page, day })).toBe((real({ page, day }).getUTCDay() + 6) % WEEK);
    }
    expect([2024, 2028, 2032].map((year) => lengthOf(pageOf(year, 1)))).toEqual([29, 29, 29]);
    expect([1900, 2000, 2026, 2100].map((year) => lengthOf(pageOf(year, 1)))).toEqual([28, 29, 28, 28]);
  });
  it('counts forwards and backwards, across months and years', () => {
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      const page = rng.int(pageOf(2024, 0), pageOf(2032, 11));
      const from = { page, day: rng.int(1, lengthOf(page)) };
      const days = rng.int(-70, 70);
      const to = plus(from, days);
      expect(real(to).getTime() - real(from).getTime()).toBe(days * 86_400_000);
      expect(daysBetween(from, to)).toBe(days);
    }
  });
  it('puts every day into the column of its weekday, and starts a new row with the first one', () => {
    for (const first of ['monday', 'sunday'] as const) {
      const week = weekFrom(first);
      expect(week[0]).toBe(first === 'monday' ? 0 : 6);
      for (let page = pageOf(2024, 0); page <= pageOf(2032, 11); page++) {
        const places = Array.from({ length: lengthOf(page) }, (_, i) => ({ day: i + 1, ...placeOf({ page, day: i + 1 }, first) }));
        for (const { day, row, column } of places) {
          expect(week[column]).toBe(weekdayOf({ page, day }));
          const next = places[day];
          if (next) expect(next.row * WEEK + next.column).toBe(row * WEEK + column + 1);
        }
        expect(places[0].row).toBe(0);
        expect(places.at(-1)!.row + 1).toBe(rowsOf(page, first));
      }
    }
  });
  it('has three months in every season', () => {
    expect(Array.from({ length: 12 }, (_, month) => seasonOf(month))).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0]);
  });
});

describe('finding a day', () => {
  const rounds = all<FindRound>({ mode: 'find' });
  it('asks for days that exist, on pages that can be opened', () => {
    for (const { round: { goal, start, pages, ask } } of rounds) {
      expect(goal.day).toBeGreaterThanOrEqual(1);
      expect(goal.day).toBeLessThanOrEqual(lengthOf(goal.page));
      for (const page of [goal.page, start]) expect(page >= pages[0] && page <= pages[1]).toBe(true);
      // Pages are only turned when that is the task.
      expect(goal.page !== start).toBe(ask === 'date' || ask === 'far');
    }
  });
  it('means exactly one day with "the second Tuesday" and "the last Friday"', () => {
    const asked = rounds.filter(({ round }) => round.ask === 'nth');
    for (const { round: { goal, rank } } of asked) {
      const same = Array.from({ length: lengthOf(goal.page) }, (_, i) => ({ page: goal.page, day: i + 1 })).filter((day) => weekdayOf(day) === weekdayOf(goal));
      expect(isSameDay(rank === 0 ? same.at(-1)! : same[rank - 1], goal)).toBe(true);
      expect(rank === 0 ? isLastOfItsKind(goal) : rankOf(goal) === rank).toBe(true);
    }
    expect(new Set(asked.map(({ round }) => round.rank)).size).toBe(4);
  });
  it('shows five weeks at most where nobody turns pages, so that small screens have big days', () => {
    for (const { round, firstDay } of rounds) expect(rowsOf(round.start, firstDay)).toBeLessThanOrEqual(5);
  });
  it('puts its little pictures beside the day that is looked for, never two on one day', () => {
    for (const { round: { goal, marks } } of rounds) {
      expect(marks.some((mark) => isSameDay(mark, goal))).toBe(false);
      expect(new Set(marks.map(({ page, day }) => `${page} ${day}`)).size).toBe(marks.length);
    }
  });
  it('never asks the same thing twice in a game', () => {
    for (const seed of SEEDS) for (const level of LEVELS) {
      const asked = (plan({ mode: 'find' }, level, seed) as FindRound[]).map(({ ask, goal, rank }) => (ask === 'some' || ask === 'nth' ? `${ask} ${weekdayOf(goal)} ${rank}` : String(goal.day)));
      expect(new Set(asked).size).toBe(asked.length);
    }
  });
});

describe('counting days', () => {
  const rounds = all<CountRound>({ mode: 'count' });
  it('has the goal so many days away, into the right direction', () => {
    for (const { round: { today, goal, days, ask, pages } } of rounds) {
      expect(daysBetween(today, goal)).toBe(ask === 'ago' ? -days : days);
      expect(days).toBeGreaterThanOrEqual(1);
      for (const { page } of [today, goal]) expect(page >= pages[0] && page <= pages[1]).toBe(true);
    }
  });
  it('stays on one page on the first two levels, and turns it on the third', () => {
    for (const { round: { today, goal }, level } of rounds) if (level < 3) expect(goal.page).toBe(today.page);
    const third = rounds.filter(({ level }) => level === 3);
    expect(third.filter(({ round }) => round.goal.page !== round.today.page).length / third.length).toBeGreaterThan(0.6);
  });
  it('offers three different numbers, and one of them is right', () => {
    for (const { round: { ask, choices, days } } of rounds) {
      expect(new Set(choices).size).toBe(ask === 'until' ? 3 : 0);
      if (ask !== 'until') continue;
      expect(choices).toContain(days);
      expect(Math.min(...choices)).toBeGreaterThanOrEqual(1);
    }
  });
  it('gets longer from round to round', () => {
    const mean = (list: number[]) => list.reduce((a, b) => a + b) / list.length;
    for (const level of LEVELS) {
      const games = SEEDS.map((seed) => (plan({ mode: 'count' }, level, seed) as CountRound[]).map(({ days }) => days));
      expect(mean(games.map((days) => days.at(-1)!))).toBeGreaterThan(mean(games.map((days) => days[0])) * 1.8);
    }
  });
  it('finds a way for every number of steps', () => {
    for (const most of [2, 27]) for (const across of [false, true]) for (const seed of SEEDS) {
      const level = { most, across, count: ['when', 'until', 'ago'] };
      for (const round of plan({ mode: 'count', levels: { 1: level } }, 1, seed, 20) as CountRound[]) expect(Math.abs(daysBetween(round.today, round.goal))).toBe(round.days);
    }
  });
});

describe('the special days of a teacher', () => {
  it('are read with a day, a month and a name', () => {
    expect(readFeast('21/3 Class party')).toEqual({ day: 21, month: 2, name: 'Class party' });
    expect(readFeast(' ٢١/٣ حفلة الصف ')).toEqual({ day: 21, month: 2, name: 'حفلة الصف' });
    expect(readFeast('29.2: Leap day')).toEqual({ day: 29, month: 1, name: 'Leap day' });
    for (const line of ['', 'party', '31/4 party', '3/13 party', '0/1 party', '4/5']) expect(readFeast(line), line).toBeNull();
  });
  it('are the goal of counting, and stars on the calendar', () => {
    const feasts = ['21/3 Class party', '29/2 Leap day', 'nonsense'];
    for (const seed of SEEDS) {
      const own = (plan({ mode: 'count', feasts }, 3, seed) as CountRound[]).filter(({ event }) => event === 'star');
      expect(own.length).toBeGreaterThanOrEqual(1);
      for (const { name, goal } of own) expect([goal.day, monthOf(goal.page)]).toEqual(name === 'Leap day' ? [29, 1] : [21, 2]);
      const marks = (plan({ mode: 'find', feasts }, 3, seed) as FindRound[]).filter(({ ask }) => ask === 'far').flatMap((round) => round.marks);
      expect(marks.some(({ name }) => name === 'Class party')).toBe(true);
      for (const { page, day, name } of marks) if (name === 'Leap day') expect([lengthOf(page), day]).toEqual([29, 29]);
    }
  });
  it('tell the teacher when a line cannot be read', () => {
    const issues = (feasts: string[]) => calendar.validate(calendar.schema.parse({ feasts }), {} as never);
    expect(issues(['21/3 Class party', ''])).toEqual([]);
    expect(issues(['31/2 party'])).toMatchObject([{ level: 'warning' }]);
  });
});

describe('the round year', () => {
  const rounds = all<OrderRound | StepsRound>({ mode: 'year' });
  it('leaves the first place filled, and brings every missing piece once', () => {
    for (const { round, firstDay } of rounds) {
      if (round.mode !== 'order') continue;
      const { ring, gaps, tray } = round;
      const order = ring === 'week' ? weekFrom(firstDay) : Array.from({ length: RING_SIZE[ring] }, (_, i) => i);
      const places = gaps.map((item) => order.indexOf(item));
      expect(places).toEqual([...places].sort((a, b) => a - b));
      expect(new Set(places).size).toBe(places.length);
      expect(Math.min(...places)).toBeGreaterThan(0);
      expect([...tray].sort()).toEqual(gaps.slice(0, TRAY).sort());
    }
  });
  it('always has the piece in the tray that belongs into the glowing place', () => {
    for (const { round } of rounds) {
      if (round.mode !== 'order') continue;
      const rng = createRng(round.gaps.length);
      let placed: number[] = [];
      while (placed.length < round.gaps.length) {
        const lying = trayAfter(round, placed).filter((item) => item !== undefined);
        expect(lying).toContain(round.gaps.find((item) => !placed.includes(item)));
        expect(new Set(lying).size).toBe(lying.length);
        // A child may put any of them where it belongs, not only the one that is asked for.
        placed = [...placed, rng.pick(lying)];
      }
      expect(trayAfter(round, placed).every((item) => item === undefined)).toBe(true);
    }
  });
  it('counts steps that lead somewhere else, and offers one right name', () => {
    for (const { round } of rounds) {
      if (round.mode !== 'steps') continue;
      const size = RING_SIZE[round.ring];
      const end = endOf(round);
      expect(Math.abs(round.start + round.add - end) % size).toBe(0);
      expect(end >= 0 && end < size && end !== round.start).toBe(true);
      if (round.choices.length === 0) continue;
      expect(new Set(round.choices).size).toBe(4);
      expect(round.choices).toContain(end);
      expect(round.choices).not.toContain(round.start);
    }
  });
  it('has another task on every level', () => {
    const kinds = LEVELS.map((level) => new Set(rounds.filter((one) => one.level === level).map(({ round }) => `${round.mode} ${round.ring}`)));
    expect(kinds.map((kind) => [...kind].sort())).toEqual([['order week'], ['order months', 'order seasons'], ['steps months', 'steps week']]);
  });
  it('says what each round asks, also when a teacher mixes the tasks', () => {
    const mixed = calendar.schema.parse({ mode: 'year', levels: { 1: { year: ['week', 'months', 'day-steps'] } } });
    const words = plan(mixed, 1, 5, 9).map((round) => [`${round.mode} ${(round as OrderRound).ring}`, calendar.instructions(mixed, 1, round).en]);
    expect(Object.fromEntries(words)).toEqual({
      'order week': 'Let’s put the days in order!', 'order months': 'Let’s put the year in order!', 'steps week': 'Let’s count around the ring!',
    });
  });
});

it('makes as many rounds as a teacher wants, with every single task alone', () => {
  for (const mode of MODES) {
    const setting = calendar.settings.find(({ id }) => id === `${mode}-tasks`)!;
    if (setting.type !== 'multi') throw new Error('not a list');
    for (const { value } of setting.options) for (const rounds of [1, 2, 20]) for (const level of LEVELS) for (const seed of [1, 2, 3]) {
      const config = setting.set(calendar.schema.parse({ mode }), [value], level);
      expect(plan(config, level, seed, rounds), `${value} ${rounds}`).toHaveLength(rounds);
    }
  }
});

it('leaves room for words in the middle of a ring, on a phone as well', () => {
  const hubs = [{ width: 2.7, height: 1.06 }, { width: 1.55, height: 1.95 }];
  for (const count of [7, 12]) {
    for (const [width, height] of [[352, 380], [366, 560], [760, 600]]) {
      const { plan } = planRingRoom(count, { width, height }, 4, hubs);
      expect(Math.max(...hubs.map((hub) => hubUnit(plan, hub, 1.35))), `${count} in ${width}x${height}`).toBeGreaterThan(62);
      expect(plan.piece.height).toBeGreaterThan(50);
    }
  }
});
