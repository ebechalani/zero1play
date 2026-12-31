// The calendar as it is, without the clock of the computer. A page is one month: year × 12 + month, January is 0.

export interface Day {
  page: number;
  /** 1 to 31. */
  day: number;
}

export const WEEK = 7;
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const pageOf = (year: number, month: number) => year * 12 + month;
export const yearOf = (page: number) => Math.floor(page / 12);
export const monthOf = (page: number) => page % 12;

export const isLeap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
/** How many days a month has. */
export const lengthOf = (page: number) => LENGTHS[monthOf(page)] + (monthOf(page) === 1 && isLeap(yearOf(page)) ? 1 : 0);

/** All days in a row, so that two of them can be compared. */
export function serialOf({ page, day }: Day): number {
  const before = yearOf(page) - 1;
  let days = before * 365 + Math.floor(before / 4) - Math.floor(before / 100) + Math.floor(before / 400) + day;
  for (let month = 0; month < monthOf(page); month++) days += lengthOf(page - monthOf(page) + month);
  return days;
}

/** Monday is 0, Sunday is 6. The first day of the year 1 was a Monday. */
export const weekdayOf = (day: Day) => (serialOf(day) - 1) % WEEK;
export const daysBetween = (from: Day, to: Day) => serialOf(to) - serialOf(from);
export const isSameDay = (one: Day, other: Day) => one.page === other.page && one.day === other.day;

/** So many days later, or earlier when the number is negative. */
export function plus({ page, day }: Day, days: number): Day {
  let [to, rest] = [page, day + days];
  while (rest > lengthOf(to)) rest -= lengthOf(to++);
  while (rest < 1) rest += lengthOf(--to);
  return { page: to, day: rest };
}

/* ---------- The page on the wall ---------- */

export type FirstDay = 'monday' | 'sunday';
/** The days of the week in the order of the page. */
export const weekFrom = (first: FirstDay) => Array.from({ length: WEEK }, (_, i) => (i + (first === 'sunday' ? 6 : 0)) % WEEK);
/** The column of a day of the week, from 0. */
export const columnOf = (weekday: number, first: FirstDay) => (first === 'sunday' ? (weekday + 1) % WEEK : weekday);

/** Where a day stands on its page. */
export function placeOf({ page, day }: Day, first: FirstDay): { row: number; column: number } {
  const place = columnOf(weekdayOf({ page, day: 1 }), first) + day - 1;
  return { row: Math.floor(place / WEEK), column: place % WEEK };
}
/** Weeks that a month touches: four, five or six. */
export const rowsOf = (page: number, first: FirstDay) => placeOf({ page, day: lengthOf(page) }, first).row + 1;
/** Weeks on the longest of these pages, the first and the last included. */
export const mostRows = ([from, to]: readonly [number, number], first: FirstDay) => Math.max(...Array.from({ length: to - from + 1 }, (_, i) => rowsOf(from + i, first)));

/** The third Tuesday of a month has the rank 3. */
export const rankOf = ({ day }: Day) => Math.ceil(day / WEEK);
export const isLastOfItsKind = ({ page, day }: Day) => day + WEEK > lengthOf(page);

/* ---------- The seasons, north of the equator ---------- */

/** Winter is 0. It begins with December. */
export const seasonOf = (month: number) => Math.floor(((month + 1) % 12) / 3);
