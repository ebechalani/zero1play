import { useLocale } from '@zero1/i18n';
import type { Find, MapRound } from './plan.ts';
import { COMPASS, LETTER_NAMES, LETTERS, PLACES, PLAIN, S, SQUARES } from './strings.ts';
import { same, type Direction, type Square } from './ways.ts';

/** How a map speaks. What is said aloud keeps its vowel marks, and says the names of letters. */
export function useWords({ guide, rows, signs, landmarks }: Pick<MapRound, 'guide' | 'rows' | 'signs' | 'landmarks'>) {
  const { t, tn, spoken, spokenCount, n } = useLocale();
  /** Rows are counted from below, as on a graph. */
  const rowNumber = (y: number) => n(rows - y);

  const placeIn = (say: typeof t, { x, y }: Square): string => {
    if (guide === 'symbols') return say(S.meet, { a: say(PLACES[signs.cols[x]]), b: say(PLACES[signs.rows[y]]) });
    if (guide === 'letters') return say === t ? `${t(LETTERS[x])}${rowNumber(y)}` : `${spoken(LETTER_NAMES[x])} ${rowNumber(y)}`;
    return say(S.square, { x: n(x + 1), y: rowNumber(y) });
  };
  const orderIn = (say: typeof t, sayCount: typeof tn, { at, from, legs }: Find): string => {
    if (legs.length === 0) return guide === 'symbols' ? placeIn(say, at) : say(S.goTo, { place: placeIn(say, at) });
    const isCompass = guide === 'compass';
    const way = legs.map(({ to, count }) => (isCompass ? sayCount(SQUARES[to], count) : `${n(count)} ${say(PLAIN[to])}`)).join(say(S.then));
    const landmark = landmarks.find(({ at }) => from && same(at, from));
    return isCompass && landmark ? say(S.from, { place: say(PLACES[landmark.id]), way }) : `${way}.`;
  };
  return {
    /** The name of a square, for eyes. */
    place: (square: Square) => placeIn(t, square),
    /** What a wrong square answers. Null where its name would say nothing new. */
    answerOf: (square: Square) => (guide === 'letters' ? t(S.here, { place: placeIn(t, square) }) : null),
    spokenAnswerOf: (square: Square) => (guide === 'letters' ? spoken(S.here, { place: placeIn(spoken, square) }) : null),
    order: (find: Find) => orderIn(t, tn, find),
    spokenOrder: (find: Find) => orderIn(spoken, spokenCount, find),
    columnSign: (x: number) => t(LETTERS[x]),
    rowNumber,
    /** What stands below the number on a card. */
    directionWord: (to: Direction) => t((guide === 'compass' ? COMPASS : PLAIN)[to]),
  };
}
