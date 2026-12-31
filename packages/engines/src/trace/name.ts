// What a sign is called, and which colour it has.
import type { Translatable } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import type { SignName } from './sign.ts';
import { ARABIC, type ArabicLetter, type Shape } from './signs.ts';
import { ACCENT_NAMES, ARABIC_NAMES, DIGIT_NAMES, SHAPE_NAMES } from './strings.ts';

const ACCENTS: Record<string, Translatable> = { é: ACCENT_NAMES.eAcute, è: ACCENT_NAMES.eGrave, à: ACCENT_NAMES.aGrave, ç: ACCENT_NAMES.cCedilla };

/** The words for a sign. A way has none. Letters are read as capitals: a voice makes "a" the word that it is in "a cow". */
export function nameOf({ alphabet, sign }: SignName): Translatable {
  switch (alphabet) {
    case 'lines': return '';
    case 'shapes': return SHAPE_NAMES[sign as Shape];
    case 'arabic': return ARABIC_NAMES[sign as ArabicLetter];
    case 'digits':
    case 'arabic-digits': return DIGIT_NAMES[`n${sign}` as keyof typeof DIGIT_NAMES];
    default: return ACCENTS[sign] ?? sign.toUpperCase();
  }
}

const PAINTS: readonly ToyColor[] = ['coral', 'blue', 'leaf', 'purple', 'orange', 'turquoise', 'pink'];

/** Every sign keeps its colour, so that neighbours in the alphabet differ. */
export function paintOf({ alphabet, sign }: SignName): ToyColor {
  const number = alphabet === 'arabic' ? ARABIC.indexOf(sign as ArabicLetter) : sign.length > 1 ? sign.length + sign.charCodeAt(0) : sign.toLowerCase().charCodeAt(0);
  return PAINTS[number % PAINTS.length];
}
