// What a press on the real keyboard means. Pure, so that tests can press every key.
import type { Lang } from '@zero1/core';
import { plainSign } from './match.ts';

/** The part of a keyboard event that counts here. */
export type Press = Pick<KeyboardEvent, 'key' | 'code' | 'shiftKey'>;

/** Which signs a game listens to. Everything else stays with the browser and the app. */
export type SignKind = 'letters' | 'digits' | 'all';

const LETTER: Record<'latin' | 'arabic', RegExp> = {
  latin: /^\p{Script=Latin}$/u,
  arabic: /^[\u0621-\u063A\u0641-\u064A]+$/,
};

/** The keys of the three rows, by the names that browsers give to their places. */
const PLACES = [
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
];
const placed = (...rows: (string | string[])[]) => Object.fromEntries(rows.flatMap((row, y) => [...row].map((sign, x) => [PLACES[y][x], sign])));

/** What lies there on the keyboard of each language, for a computer that is set to another one. */
const BY_PLACE: Record<Lang, Record<string, string>> = {
  en: placed('qwertyuiop', 'asdfghjkl', 'zxcvbnm'),
  fr: placed('azertyuiop', 'qsdfghjklm', 'wxcvbn'),
  ar: { ...placed('ضصثقفغعهخحجد', 'شسيبلاتنمكطذ', ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ']), Backquote: 'ذ' },
};
/** The second level of the Arabic keyboard: the hamza forms of alif, and marks. */
const HAMZA: Record<string, string> = { KeyH: 'أ', KeyY: 'إ', KeyN: 'آ' };
const ARABIC_MARKS: Record<string, string> = { KeyK: '،', Comma: ',', Period: '.', Slash: '؟' };

const MARKS = /^[.,;:?!'"()+=*/،؛؟-]$/;

/**
 * The sign of a press, or null when it is none that the game wants. Digits are always 0 to 9 and the
 * decimal sign is always a comma, whatever the keyboard sends. Letters come as they were typed.
 */
export function signOf({ key, code, shiftKey }: Press, lang: Lang, kind: SignKind = 'all'): string | null {
  // Names of keys such as "F1" or "Shift" are no signs. Some keyboards send لا as two letters at once.
  const isSign = [...key].length === 1 || /^\u0644[\u0622\u0623\u0625\u0627]$/.test(key);
  if (!isSign) return null;
  // A single letter for the ligature of keyboards that send it as one.
  const sign = /[\uFB50-\uFEFF]/.test(key) ? key.normalize('NFKC') : key;
  const plain = plainSign(sign);

  if (/^\d$/.test(plain)) return kind === 'letters' ? null : plain;
  if (kind === 'digits') {
    // A French keyboard has é and - where the digits are.
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
    if (digit) return digit;
    if (plain === '-') return '-';
    return /^[.,٫،]$/.test(sign) ? ',' : null;
  }

  const isOwn = LETTER[lang === 'ar' ? 'arabic' : 'latin'].test(sign);
  if (isOwn) return sign;
  // The keyboard writes with other letters than the child. In Arabic, some letters lie on keys that are marks elsewhere.
  const isForeign = LETTER.latin.test(sign) || LETTER.arabic.test(sign);
  if (lang === 'ar') {
    const here = shiftKey ? HAMZA[code] : BY_PLACE.ar[code];
    if (here) return here;
    if (shiftKey && kind === 'all' && sign !== '؟' && ARABIC_MARKS[code]) return ARABIC_MARKS[code];
  } else if (isForeign && BY_PLACE[lang][code]) {
    return shiftKey ? BY_PLACE[lang][code].toUpperCase() : BY_PLACE[lang][code];
  }
  if (isForeign) return null;
  if (plain === "'") return '’';
  if (kind === 'letters') return plain === '-' ? '-' : null;
  if (/^[ \u00A0\u202F]$/.test(sign)) return ' ';
  return MARKS.test(plain) ? sign : null;
}
