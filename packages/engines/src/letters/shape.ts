// How a word looks while some of its letters are missing. In Arabic the strokes go on into the gaps.
import { areJoined, type Letter } from './words.ts';

/** Asks the font for the form that a letter has beside a neighbour. */
const JOINER = '\u200D';

/** Letters that stand together, or one place that is or was empty. */
export type Part =
  | { kind: 'run'; text: string; from: number; marked: boolean }
  | { kind: 'well'; text: string; at: number; joinsBefore: boolean; joinsNext: boolean };

const joins = (letters: readonly Letter[], i: number) => areJoined(letters[i]?.sign, letters[i + 1]?.sign);

/** The letters from `from` to `to`, in the forms that they have inside of their word. */
export const written = (letters: readonly Letter[], from: number, to = from) =>
  `${joins(letters, from - 1) ? JOINER : ''}${letters.slice(from, to + 1).map(({ sign, marks }) => sign + marks).join('')}${joins(letters, to) ? JOINER : ''}`;

/** Whether a stroke is seen in an empty place: only when it comes from a letter that stands already. */
export const reaches = (part: Extract<Part, { kind: 'well' }>, isThere: (at: number) => boolean) => ({ before: part.joinsBefore && isThere(part.at - 1), next: part.joinsNext && isThere(part.at + 1) });

/** Cuts a word where a place has to be a well of its own, or where another colour begins. */
export function partsOf(letters: readonly Letter[], wells: readonly number[], marked: readonly number[] = []): Part[] {
  const isMarked = letters.map((_, i) => marked.includes(i));
  // ل and ا are one sign when they stand together, so they have one colour.
  letters.forEach(({ sign }, i) => {
    if (sign === 'ل' && 'اأإآ'.includes(letters[i + 1]?.sign ?? ' ') && (isMarked[i] || isMarked[i + 1])) isMarked[i] = isMarked[i + 1] = true;
  });
  const parts: Part[] = [];
  let from = 0;
  const endRun = (to: number) => {
    if (to >= from) parts.push({ kind: 'run', text: written(letters, from, to), from, marked: isMarked[from] });
  };
  letters.forEach((_, i) => {
    if (wells.includes(i)) {
      endRun(i - 1);
      parts.push({ kind: 'well', text: written(letters, i), at: i, joinsBefore: joins(letters, i - 1), joinsNext: joins(letters, i) });
      from = i + 1;
    } else if (i > from && isMarked[i] !== isMarked[i - 1]) {
      endRun(i - 1);
      from = i;
    }
  });
  endRun(letters.length - 1);
  return parts;
}
