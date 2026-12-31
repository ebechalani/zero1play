// Special days that a teacher writes down, one in each line: "21/3 Mother's day".
import { lengthOf, pageOf } from './dates.ts';

export interface Feast {
  /** January is 0. */
  month: number;
  day: number;
  name: string;
}

const western = (line: string) => line.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

/** The day comes first, then the month and the name. Null when a line cannot be read or the day does not exist. */
export function readFeast(line: string): Feast | null {
  const [, day, month, name] = /^\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})[\s:.،,-]+(\S.*?)\s*$/.exec(western(line)) ?? [];
  if (!name || Number(month) < 1 || Number(month) > 12) return null;
  // In a leap year February has all its days.
  const exists = Number(day) >= 1 && Number(day) <= lengthOf(pageOf(2024, Number(month) - 1));
  return exists ? { day: Number(day), month: Number(month) - 1, name } : null;
}

export const readFeasts = (lines: readonly string[]): Feast[] => lines.flatMap((line) => readFeast(line) ?? []);
