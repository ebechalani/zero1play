// Where notes stand. One line lies 10 below the other, and the upper one is at y = 0.
import type { Clef } from './clefs.ts';
import { stepOf } from './notes.ts';

/** The step on the lowest line: E in the treble clef, G in the bass clef. */
const LOWEST_LINE: Record<Clef, number> = { treble: 30, bass: 18 };

/** How many half spaces above the lowest line. */
const placeOf = (clef: Clef, pitch: number) => stepOf(pitch) - LOWEST_LINE[clef];
export const heightOf = (clef: Clef, pitch: number) => 40 - 5 * placeOf(clef, pitch);

/** The short lines for a note that is higher or lower than the staff. */
export function helperLines(clef: Clef, pitch: number): number[] {
  const place = placeOf(clef, pitch);
  const lines: number[] = [];
  for (let line = -2; line >= place; line -= 2) lines.push(40 - 5 * line);
  for (let line = 10; line <= place; line += 2) lines.push(40 - 5 * line);
  return lines;
}

/** From the middle line on, stems point down. */
export const stemGoesDown = (clef: Clef, pitch: number) => placeOf(clef, pitch) >= 4;

/** Room for the clef, and for one note. */
export const CLEF_ROOM = 36;
export const NOTE_ROOM = 24;
const END = 6;
const LABEL_ROOM = 17;
/** The clefs need this much. */
const HIGHEST = { treble: -17, bass: -6 };
const DEEPEST = { treble: 60, bass: 46 };

export interface StaffBox {
  top: number;
  height: number;
  width: number;
  /** Where the names stand. */
  labels: number;
}

/** The part of the paper that is needed for these pitches. It stays the same while a child plays when it gets all of them. */
export function staffBox(clef: Clef, pitches: readonly number[], places: number, hasLabels: boolean): StaffBox {
  const heights = pitches.map((pitch) => heightOf(clef, pitch));
  // A note with its stem, and a little more to hop.
  const top = Math.min(HIGHEST[clef], ...pitches.map((pitch, i) => heights[i]! - (stemGoesDown(clef, pitch) ? 13 : 38)));
  const bottom = Math.max(DEEPEST[clef], ...pitches.map((pitch, i) => heights[i]! + (stemGoesDown(clef, pitch) ? 34 : 9)));
  const labels = Math.max(56, ...heights.map((y) => y + 8), ...pitches.map((pitch, i) => (stemGoesDown(clef, pitch) ? heights[i]! + 32 : 0))) + 12;
  return { top, height: (hasLabels ? Math.max(bottom, labels - 12 + LABEL_ROOM) : bottom) - top, width: CLEF_ROOM + places * NOTE_ROOM + END, labels };
}
export const placeX = (index: number) => CLEF_ROOM + (index + 0.5) * NOTE_ROOM;
