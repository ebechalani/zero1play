// What a note is: its step on the staff, its name, its colour and its sign.
// A pitch counts semitones as pianos do: 60 is middle C, 72 the C above it.
import { defineStrings, useLocale, type Phrase } from '@zero1/i18n';
import type { ToyColor } from '@zero1/ui';
import type { SignName } from './signs.tsx';

export const MIDDLE_C = 60;
/** Semitones above C of the seven white keys. */
const WHITE = [0, 2, 4, 5, 7, 9, 11];

export const isBlack = (pitch: number) => !WHITE.includes(pitch % 12);
/** The same letter in every octave: 0 is C, 6 is B. A black key takes the letter of the white key below it, as a sharp. */
export const letterOf = (pitch: number) => WHITE.findLastIndex((white) => white <= pitch % 12);
/** Counts lines and spaces of the staff, one for each white key. Middle C is 28. */
export const stepOf = (pitch: number) => (Math.floor(pitch / 12) - 1) * 7 + letterOf(pitch);
/** The white key of a step. */
export const pitchOf = (step: number) => (Math.floor(step / 7) + 1) * 12 + WHITE[step % 7]!;
/** All white keys from one pitch to another, both included. */
export const whiteKeys = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((pitch) => !isBlack(pitch));

export interface NoteLook {
  paint: ToyColor;
  sign: SignName;
}
const LOOKS: NoteLook[] = [
  { paint: 'coral', sign: 'circle' },
  { paint: 'orange', sign: 'triangle' },
  { paint: 'yellow', sign: 'star' },
  { paint: 'leaf', sign: 'square' },
  { paint: 'turquoise', sign: 'heart' },
  { paint: 'blue', sign: 'moon' },
  { paint: 'purple', sign: 'flower' },
];
const HIGH_C: NoteLook = { paint: 'pink', sign: 'ring' };
/** Every white key from C to C has a colour and a sign of its own, on every instrument and on the staff. */
export const lookOf = (pitch: number): NoteLook => (pitch >= MIDDLE_C + 12 && pitch % 12 === 0 ? HIGH_C : LOOKS[letterOf(pitch)]!);

const N = defineStrings('music-notes', {
  c: { en: 'C', fr: 'do', ar: 'دُو' },
  d: { en: 'D', fr: 'ré', ar: 'رِي' },
  e: { en: 'E', fr: 'mi', ar: 'مِي' },
  f: { en: 'F', fr: 'fa', ar: 'فَا' },
  g: { en: 'G', fr: 'sol', ar: 'صُول' },
  a: { en: 'A', fr: 'la', ar: 'لَا' },
  b: { en: 'B', fr: 'si', ar: 'سِي' },
  sharp: { en: '{note} sharp', fr: '{note} dièse', ar: '{note} دِيِيز' },
  /** The names to sing, where the others are letters. */
  do: { en: 'do', fr: 'do', ar: 'دُو' },
  re: { en: 're', fr: 'ré', ar: 'رِي' },
  mi: { en: 'mi', fr: 'mi', ar: 'مِي' },
  fa: { en: 'fa', fr: 'fa', ar: 'فَا' },
  sol: { en: 'sol', fr: 'sol', ar: 'صُول' },
  la: { en: 'la', fr: 'la', ar: 'لَا' },
  ti: { en: 'ti', fr: 'si', ar: 'سِي' },
});
const LETTERS: Phrase[] = [N.c, N.d, N.e, N.f, N.g, N.a, N.b];
const SUNG: Phrase[] = [N.do, N.re, N.mi, N.fa, N.sol, N.la, N.ti];

/** `nameOf(60)` is "C", "do" or "دُو", and `spokenNameOf` the same for the voice. `sungNameOf(60)` is "do" in every language. */
export function useNoteNames() {
  const { t, spoken } = useLocale();
  const name = (pitch: number, say: typeof t) => {
    const note = say(LETTERS[letterOf(pitch)]);
    return isBlack(pitch) ? say(N.sharp, { note }) : note;
  };
  return {
    nameOf: (pitch: number) => name(pitch, t),
    spokenNameOf: (pitch: number) => name(pitch, spoken),
    sungNameOf: (pitch: number) => t(SUNG[letterOf(pitch)]),
  };
}
