// Where every letter lies, and how large a key can be. Pure, so that tests can count the keys.
// Rows are written from left to right as they lie on the table, also those of the Arabic keyboard.
import type { Lang } from '@zero1/core';
import type { Size } from '../shared/useStageSize.ts';

export type PadAction = 'space' | 'delete' | 'enter' | 'case' | 'fold';

export interface PadKey {
  /** The sign itself, or the name of what the key does. Unique on its pad. */
  id: string;
  action?: PadAction;
  /** Measured in ordinary keys. */
  width: number;
}
export type PadRows = PadKey[][];

export interface PadPlan {
  rows: PadRows;
  /** Room of one ordinary key with the gap around it, in pixels. */
  cell: Size;
  /** The whole pad. */
  size: Size;
}

export interface KeyboardOptions {
  lang: Lang;
  /** `standard`: as on a real keyboard. `abc`: in the order of the alphabet. */
  layout?: 'standard' | 'abc';
  /** A row with 1 to 9 and 0. */
  digits?: boolean;
  /** What does not belong to the alphabet, but to its words: é, ç, œ and the hamza forms of alif, ة, ى. */
  accents?: boolean;
  /** Full stop, comma, question mark and so on. */
  marks?: boolean;
  space?: boolean;
  delete?: boolean;
  enter?: boolean;
  /** A key between small and capital letters. */
  case?: boolean;
  /** A key that puts the keyboard away. */
  fold?: boolean;
  /** Only these letters are there. */
  shown?: readonly string[];
}

export interface NumberPadOptions {
  /** Only these digits, such as those of a die. */
  shown?: readonly string[];
  comma?: boolean;
  minus?: boolean;
  delete?: boolean;
  enter?: boolean;
}

export const DIGITS: readonly string[] = [...'1234567890'];

/** The 26 letters of English and French, the 28 of Arabic, in their order. */
export const ALPHABET: Record<Lang, readonly string[]> = {
  en: [...'abcdefghijklmnopqrstuvwxyz'],
  fr: [...'abcdefghijklmnopqrstuvwxyz'],
  ar: [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'],
};

/** Other signs that words are written with. */
export const ACCENTS: Record<Lang, readonly string[]> = {
  en: [],
  fr: [...'éèêàçùâôîûëïœ'],
  ar: ['ء', 'أ', 'إ', 'آ', 'ؤ', 'ئ', 'ة', 'ى', 'لا'],
};

const FRENCH = ['azertyuiop', 'qsdfghjklm', 'wxcvbn'].map((row) => [...row]);
const ENGLISH = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((row) => [...row]);
/** ذ lies at the end of the second row, as on many keyboards that are sold in Arab countries. */
const ARABIC = [[...'ضصثقفغعهخحجد'], [...'شسيبلاتنمكطذ'], ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ']];
const HAMZA = ['أ', 'إ', 'آ'];

const MARKS: Record<Lang, [before: string[], after: string[]]> = {
  en: [['’', ','], ['.', '?', '!']],
  fr: [['’', '-', ','], ['.', '?', '!']],
  ar: [['،', '.'], ['؟', '!']],
};

const chunk = <T>(items: readonly T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Arrangements of the same letters. The room decides between them. */
function letterRows({ lang, layout = 'standard', accents = true }: KeyboardOptions): string[][][] {
  if (layout === 'abc') {
    // The Arabic alphabet begins on the right.
    const inOrder = (row: string[]) => (lang === 'ar' ? row.reverse() : row);
    return [7, 9, 10, 13, 14].map((cols) => [...chunk(ALPHABET[lang], cols), ...(accents ? chunk(ACCENTS[lang], cols) : [])].map(inOrder));
  }
  if (lang === 'en') return [ENGLISH];
  if (lang === 'fr') {
    if (!accents) return [FRENCH];
    // Above the letters, where a real French keyboard has some of them, or beside them where there is room.
    return [
      [[...'éèêàçùâôîû'], FRENCH[0], FRENCH[1], [...FRENCH[2], ...'ëïœ']],
      [[...FRENCH[0], ...'éèê'], [...FRENCH[1], ...'àçù'], [...FRENCH[2], ...'âôîûëïœ']],
    ];
  }
  const hamza = accents ? HAMZA : [];
  // A phone is too narrow for twelve keys. What lies further to the right gets a row of its own.
  const narrow = [...ARABIC.map((row) => row.slice(0, 10)), [...hamza, 'ذ', 'ط', 'ج', 'د']];
  return [[...ARABIC.slice(0, 2), [...ARABIC[2], ...hamza]], ...(accents ? [[...ARABIC, hamza]] : []), narrow];
}

const letter = (id: string): PadKey => ({ id, width: 1 });
const action = (id: PadAction, width: number): PadKey => ({ id, action: id, width });
export const widthOf = (row: PadKey[]) => row.reduce((sum, { width }) => sum + width, 0);

/** Every arrangement of a keyboard with these wishes. */
export function keyboardRows(options: KeyboardOptions): PadRows[] {
  const { lang, digits, marks, space, shown } = options;
  let arrangements = letterRows(options);
  if (shown) {
    arrangements = arrangements.map((rows) => rows.map((row) => row.filter((sign) => shown.includes(sign))).filter(({ length }) => length > 0));
    // A few keys may also stand side by side.
    const inARow = arrangements[0].flat();
    if (inARow.length <= 10) arrangements.push([inARow]);
  }
  return arrangements.map((letters) => {
    const rows: PadRows = letters.map((row) => row.map(letter));
    if (digits) rows.unshift(DIGITS.map(letter));
    const cols = Math.max(shown ? 1 : 6, ...rows.map(widthOf));
    const [before, after] = marks ? MARKS[lang] : [[], []];
    const needsBottom = Boolean(marks || space);
    const bottom: PadKey[] = [...before.map(letter), ...(space ? [action('space', 0)] : []), ...after.map(letter)];

    // Keys that do something stand at the end of the last letters where there is room, as on a phone.
    const last = rows.at(-1) ?? [];
    const place = (id: PadAction, atStart: boolean) => {
      const free = cols - widthOf(last);
      const row = free >= 1 ? last : bottom;
      const key = action(id, row === last ? Math.min(1.5, free) : 1.5);
      if (atStart) row.unshift(key);
      else row.push(key);
    };
    if (options.case) place('case', true);
    if (options.delete) place('delete', false);
    if (options.enter && needsBottom) bottom.push(action('enter', 1.5));
    else if (options.enter) place('enter', false);
    if (options.fold && needsBottom) bottom.push(action('fold', 1));
    else if (options.fold) place('fold', false);

    // French has many marks. On a phone the other keys make room for them.
    if (widthOf(bottom) + (space ? 2 : 0) > cols) for (const key of bottom) if (key.action) key.width = Math.min(1, key.width);
    const wide = bottom.find(({ id }) => id === 'space');
    if (wide) wide.width = Math.max(2, Math.min(6, cols - widthOf(bottom)));
    return bottom.length > 0 ? [...rows, bottom] : rows;
  });
}

/** Every arrangement of a pad with numbers: a block as on a telephone, two rows, or one. */
export function numberPadRows({ shown, comma, minus, ...wish }: NumberPadOptions): PadRows[] {
  const digits = DIGITS.filter((digit) => !shown || shown.includes(digit));
  const extras = [...(minus ? ['-'] : []), ...(comma ? [','] : [])];
  const actions = [...(wish.delete ? [action('delete', 1)] : []), ...(wish.enter ? [action('enter', 1)] : [])];
  const arrangements: PadRows[] = [];

  if (digits.length > 3) {
    const block: PadRows = chunk(digits, 3).map((row) => row.map(letter));
    const last = block.at(-1)!;
    const isZero = last.length === 1;
    const beside: PadKey[] = [...extras.map(letter), ...actions];
    // The zero lies in the middle, or takes two places. What stands beside it are signs, or else the two other keys.
    if (isZero && beside.length <= 2) {
      if (beside.length === 1) last[0].width = 2;
      if (beside.length === 2) last.unshift(beside.shift()!);
      last.push(...beside);
      arrangements.push(block);
    } else {
      if (isZero && extras.length === 1) last[0].width = 2;
      if (minus) last.unshift(letter('-'));
      if (comma) last.push(letter(','));
      arrangements.push(actions.length > 0 ? [...block, actions.map((key) => ({ ...key, width: 3 / actions.length }))] : block);
    }
  }
  const signs = [...digits, ...extras];
  for (const cols of new Set([Math.ceil(signs.length / 2), signs.length])) {
    const rows: PadRows = chunk(signs, cols).map((row) => row.map(letter));
    actions.forEach((key, i) => rows[i % rows.length].push(key));
    arrangements.push(rows);
  }
  return arrangements;
}

export interface KeyLimits {
  /** The largest key, in pixels. */
  max: number;
  /** The widest and the highest shape of a key: its width divided by its height. */
  flat: number;
  tall: number;
}

/** Fills the room with the arrangement whose keys are the largest. */
export function fitRows(arrangements: PadRows[], room: Size, { max, flat, tall }: KeyLimits): PadPlan {
  let best: PadPlan = { rows: [], cell: { width: 0, height: 0 }, size: { width: 0, height: 0 } };
  let bestScore = -1;
  for (const rows of arrangements) {
    const cols = Math.max(1, ...rows.map(widthOf));
    // The case around the keys is as thick as a fifth of a key.
    const across = room.width / (cols + EDGE);
    const down = room.height / (rows.length + EDGE);
    const width = Math.min(across, down * flat, max);
    const height = Math.min(down, width / tall, max);
    // Fingers need width more than height.
    const score = Math.min(width, height * 1.25) + Math.min(width, height) / 100;
    if (score <= bestScore) continue;
    bestScore = score;
    best = { rows, cell: { width, height }, size: { width: width * (cols + EDGE), height: height * (rows.length + EDGE) } };
  }
  return best;
}
/** Both sides of the case together, in keys. */
const EDGE = 0.24;

export const planKeyboard = (options: KeyboardOptions, room: Size): PadPlan => fitRows(keyboardRows(options), room, { max: Math.max(92, room.width / 13), flat: 1.5, tall: 0.72 });
export const planNumberPad = (options: NumberPadOptions, room: Size): PadPlan => fitRows(numberPadRows(options), room, { max: Math.max(112, room.height / 6), flat: 1.35, tall: 0.85 });
