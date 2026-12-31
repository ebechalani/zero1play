// Which times come up. Within a level the first rounds are easier than the last ones.
import type { Rng } from '@zero1/core';
import { targetsFor } from '../kit/pictures.ts';
import { momentAt } from './day.ts';
import { DAY, DIAL, dialHour, HOUR, inDay, isSameDial, minuteOf } from './times.ts';

/** Minutes from one possible time to the next. */
export const STEPS = [30, 15, 5, 1] as const;
export type Step = (typeof STEPS)[number];
export const LOOKS = ['digits', 'words', 'mixed'] as const;
export type Look = 'digits' | 'words';

interface Timed {
  /** What the hands show, or have to show. */
  time: number;
  look: Look;
}
/** The hands stand still. What time is it? */
export interface ReadRound extends Timed {
  mode: 'read';
  /** Three times to choose from, or none when children set the digits themselves. */
  choices: number[];
}
/** A time is told, and the hands have to be turned. */
export interface TurnRound extends Timed {
  mode: 'set';
  start: number;
}
/** Some time goes by. */
export interface LaterRound extends Timed {
  mode: 'later';
  add: number;
  choices: number[];
}
export type ClockRound = ReadRound | TurnRound | LaterRound;

export interface Wish {
  mode: ClockRound['mode'];
  step: Step;
  look: (typeof LOOKS)[number];
  isChoosing: boolean;
  /** Up to 23 o'clock. */
  day: boolean;
  /** The full hour is passed on the way. */
  across: boolean;
  count: number;
}

/** From breakfast to dinner every hour of the dial comes up once. */
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
/** Hours that sound different on a digital clock come first. */
const DAY_HOURS = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 7, 10];
const FIVE = [5, 10, 20, 25, 35, 40, 50, 55];
const SINGLE = Array.from({ length: HOUR }, (_, minute) => minute).filter((minute) => minute % 5 !== 0);
/** Minutes that begin a level, and those that end it. */
const MINUTES: Record<Step, [early: number[], late: number[]]> = {
  30: [[0], [30, 0, 30]],
  15: [[30, 0], [15, 45]],
  5: [[15, 30, 45], FIVE],
  1: [FIVE, SINGLE],
};
const EARLY = 0.4;

/** What takes time in the pictures of the day. The first half is easier. */
const ADDS: Record<Step, [early: number[], late: number[]]> = {
  30: [[60], [30, 120, 30, 60]],
  15: [[30, 60], [15, 45, 90]],
  5: [[30, 15, 60], [10, 20, 25, 40, 45, 5]],
  1: [[20, 30, 45], [25, 35, 40, 50, 55, 75, 80, 90]],
};

/** One list for the first rounds and another one for the rest. */
const inTurn = (rng: Rng, [early, late]: [number[], number[]], count: number) => {
  const first = Math.ceil(count * EARLY);
  return [...targetsFor(rng, early, first), ...targetsFor(rng, late, count - first)];
};

/** Reads the short hand as minutes and the long one as hours. */
const swapped = (time: number) => (minuteOf(time) / 5 || 12) * HOUR + (dialHour(time) % 12) * 5;

/** What somebody chooses who reads one of the hands wrong. One of them is an hour beside it, the other one has other minutes. */
function misread(rng: Rng, time: number, step: Step): number[] {
  const minutes = minuteOf(time);
  // Shortly before the full hour the short hand points to the next number already.
  const hours = minutes >= 30 ? [time + HOUR] : [time + HOUR, time - HOUR];
  const mirrored = time - minutes + ((HOUR - minutes) % HOUR);
  const others =
    step === 30 ? [time + 30, time - 30]
    : step === 15 ? [mirrored, time + 15, time - 15, time + 30]
    : [mirrored, ...(minutes % 5 === 0 ? [swapped(time)] : []), time + 5, time - 5, time + 10, time - 10];
  return pickThree(rng, time, hours, others);
}

/** What somebody chooses who forgets the full hour on the way, or counts too far. */
function miscounted(rng: Rng, end: number, { add, step }: { add: number; step: Step }): number[] {
  const isAcross = minuteOf(end) < add % HOUR;
  const near = Math.max(step, 5);
  return pickThree(rng, end, isAcross ? [end - HOUR] : [end + HOUR, end - HOUR], [end - add, end + near, end - near, end + 30]);
}

/** The answer and two others, one of each kind, which look different on every clock. */
function pickThree(rng: Rng, answer: number, hours: number[], minutes: number[]): number[] {
  const three = [answer];
  for (const some of [hours, minutes, [answer + 3 * HOUR]]) {
    const next = rng.shuffle(some).find((time) => three.every((other) => !isSameDial(time, other)));
    if (next !== undefined && three.length < 3) three.push(next);
  }
  return rng.shuffle(three.map(inDay));
}

/** Where the hands stand at the beginning. Clocks in shops like to show ten past ten. */
const startFor = (time: number, step: Step) => [step <= 5 ? 610 : 0, 0, 360].find((start) => !isSameDial(start, time))!;

export function planClock(rng: Rng, { mode, step, look, isChoosing, day, across, count }: Wish): ClockRound[] {
  const looks: Look[] = look === 'mixed' ? ['digits', 'words'] : [look];
  const lookAt = targetsFor(rng, looks, count);
  if (mode === 'later') return planLater(rng, { step, isChoosing, across, count, lookAt });
  const hours = targetsFor(rng, day ? DAY_HOURS : HOURS, count);
  return inTurn(rng, MINUTES[step], count).map((minutes, i): ClockRound => {
    const time = hours[i] * HOUR + minutes;
    return mode === 'set'
      ? { mode, time, look: lookAt[i], start: startFor(time, step) }
      : { mode, time, look: lookAt[i], choices: isChoosing ? misread(rng, time, step) : [] };
  });
}

/** The pictures of the day begin with getting up and end in bed. */
const [MORNING, EVENING] = [6 * HOUR, 21 * HOUR];

function planLater(rng: Rng, { step, isChoosing, across, count, lookAt }: Pick<Wish, 'step' | 'isChoosing' | 'across' | 'count'> & { lookAt: Look[] }): LaterRound[] {
  const adds = inTurn(rng, ADDS[step], count);
  const [early, late] = MINUTES[step];
  /** Places of the hands, before and after. No two rounds have the same answer. */
  const begun = new Set<number>();
  const ends = new Set<number>();
  return adds.map((add, i) => {
    const rest = add % HOUR;
    const fits = (minutes: number) => rest === 0 || (across ? minutes + rest > HOUR : minutes + rest <= HOUR);
    // Full hours are always possible to start from, except when the next one has to be passed.
    const lists = [i < count * EARLY ? early : late, [...early, ...late], [0, 30, 45, 55]];
    const minutes = lists.map((list) => list.filter((minute) => minute % step === 0 && fits(minute))).find((list) => list.length > 0) ?? [0];
    const starts = minutes.flatMap((minute) => Array.from({ length: 24 }, (_, hour) => hour * HOUR + minute)).filter((time) => time >= MORNING && time + add <= EVENING);
    const fresh = starts.filter((time) => !begun.has(time % DIAL) && !ends.has((time + add) % DIAL));
    // From breakfast to school is a better story than from school to school.
    const told = fresh.filter((time) => momentAt(time) !== momentAt(time + add));
    const time = rng.pick([told, fresh, starts].find((times) => times.length > 0)!);
    begun.add(time % DIAL);
    ends.add((time + add) % DIAL);
    return { mode: 'later', time, add, look: lookAt[i], choices: isChoosing ? miscounted(rng, time + add, { add, step }) : [] };
  });
}

/** What is asked for in a round. */
export const answerOf = (round: ClockRound): number => (round.mode === 'later' ? (round.time + round.add) % DAY : round.time);
