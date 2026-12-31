// A sign, ready to be drawn: its strokes, its room and the lines on which it stands.
import { ACCENTS, ARABIC, DIGITS as DIGIT_SIGNS, formsOf, LETTERS, SHAPES as SHAPE_SIGNS, type ArabicLetter, type Alphabet, type Form, type Line, type Shape } from './signs.ts';
import { arabicStrokes } from './strokes/arabic.ts';
import { CAPITALS } from './strokes/capitals.ts';
import { ARABIC_DIGITS, DIGITS } from './strokes/digits.ts';
import { LINES } from './strokes/lines.ts';
import { SHAPES } from './strokes/shapes.ts';
import { SMALL } from './strokes/small.ts';
import { boxOf, trackOf, type Box, type Track } from './track.ts';

export interface SignName {
  alphabet: Alphabet;
  sign: string;
  form?: Form;
}

export interface Sign {
  tracks: readonly Track[];
  /** The room that its centre lines need. */
  box: Box;
  /** Heights of the lines in a writing book: the first is the one it stands on. */
  lines: readonly number[];
  /** Arabic letters have their teeth and dots close together, so they are drawn with a thinner pen. */
  weight: number;
}

function strokesOf({ alphabet, sign, form }: SignName): readonly string[] {
  switch (alphabet) {
    case 'lines': return [LINES[sign as Line]];
    case 'shapes': return SHAPES[sign as Shape];
    case 'small': return SMALL[sign];
    case 'capitals': return CAPITALS[sign];
    case 'digits': return DIGITS[sign];
    case 'arabic-digits': return ARABIC_DIGITS[sign];
    case 'arabic': return arabicStrokes(ARABIC.find((letter) => letter === sign) as ArabicLetter, form);
  }
}

const BOOK: Record<Alphabet, { lines: number[]; weight: number }> = {
  lines: { lines: [], weight: 0.8 },
  shapes: { lines: [], weight: 0.9 },
  small: { lines: [100, 45, 0, 145], weight: 0.86 },
  capitals: { lines: [100, 0, 45], weight: 0.9 },
  arabic: { lines: [100, 12, 145], weight: 0.72 },
  digits: { lines: [100, 0, 50], weight: 0.9 },
  'arabic-digits': { lines: [100, 0, 50], weight: 0.9 },
};

export function signOf(name: SignName): Sign {
  const tracks = strokesOf(name).map((stroke) => trackOf(stroke));
  return { tracks, box: boxOf(tracks.flatMap(({ points }) => points)), ...BOOK[name.alphabet] };
}

/** A way that fills this room. It begins where the reader begins, so Arabic children walk from right to left. */
export function lineOf(line: Line, { width, height, isUpright = false }: { width: number; height: number; isUpright?: boolean }, isRightToLeft: boolean): Sign {
  const track = trackOf(LINES[line], ({ x, y }) => {
    const [along, across] = isUpright ? [y, x] : [x, y];
    return { x: ((isRightToLeft ? 100 - along : along) * width) / 100, y: (across * height) / 100 };
  });
  return { tracks: [track], box: { left: 0, top: 0, width, height }, ...BOOK.lines };
}

/** Everything else that could have been written in the place of this sign. */
export function rivalsOf({ alphabet, sign, form }: SignName): (readonly Track[])[] {
  const signs: Record<Alphabet, readonly string[]> = {
    lines: [],
    shapes: SHAPE_SIGNS,
    small: [...LETTERS, ...ACCENTS],
    capitals: LETTERS.map((letter) => letter.toUpperCase()),
    arabic: form ? ARABIC.filter((letter) => formsOf(letter).includes(form)) : ARABIC,
    digits: DIGIT_SIGNS,
    'arabic-digits': DIGIT_SIGNS,
  };
  return signs[alphabet].filter((other) => other !== sign).map((other) => signOf({ alphabet, sign: other, form }).tracks);
}
