// Is it the sign that was asked for? Capitals and vowel marks never matter, accents only when somebody says so.
import { stripTashkeel } from '@zero1/core';

export interface MatchOptions {
  /** Also accepts a letter without its accent or its hamza: e for é, ا for أ. */
  loose?: boolean;
}

const EASTERN = /[\u0660-\u0669\u06F0-\u06F9]/g;

/** One spelling for the same sign: 3 for ٣, small letters, straight apostrophes, no vowel marks. */
export function plainSign(sign: string): string {
  return stripTashkeel(sign.normalize('NFKC'))
    .normalize('NFC')
    .replace(EASTERN, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[\u2018\u2019\u02BC`´]/g, "'")
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .toLowerCase();
}

/** Without accents, and hamza and madda, which come loose from their letter. ة and ى stay: they are other letters. */
function bare(sign: string): string {
  return sign
    .normalize('NFD')
    .replace(/[\u0300-\u036F\u0653-\u0655]/g, '')
    .replace(/\u0671/g, 'ا')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
}

/** Whether a sign or a whole word was typed right. */
export function matches(typed: string, wanted: string, { loose = false }: MatchOptions = {}): boolean {
  const [a, b] = [plainSign(typed), plainSign(wanted)];
  return a === b || (loose && bare(a) === bare(b));
}
