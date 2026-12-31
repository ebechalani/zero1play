// Finds room for the names on a map: they may neither cover each other nor leave the board.
import type { Size } from '@zero1/engine-sdk';

export interface LabelWish {
  id: string;
  text: string;
  /** The middle of its place, in pixels. */
  x: number;
  y: number;
  /** How far away from the middle the name stands when it is beside it. */
  away: number;
  /** The middle itself is taken, for example by a picture. */
  isBeside?: boolean;
}
export interface Label extends Size {
  id: string;
  lines: string[];
  /** Its middle. */
  x: number;
  y: number;
}

/** Vowel marks take no room. */
const lengthOf = (text: string) => text.replace(/[\u064B-\u0652\u0670]/g, '').length;
const isArabic = (text: string) => /[\u0600-\u06FF]/.test(text);

/** Long names stand on two lines, broken where both are about as long. */
export function linesOf(text: string): string[] {
  const words = text.split(/(?<=-)| /).filter(Boolean);
  if (lengthOf(text) < 10 || words.length < 2) return [text];
  const cuts = words.slice(1).map((_, i) => {
    const join = (part: string[]) => part.reduce((line, word) => line + (line && !line.endsWith('-') ? ' ' : '') + word, '');
    return [join(words.slice(0, i + 1)), join(words.slice(i + 1))];
  });
  const widest = (lines: string[]) => Math.max(...lines.map(lengthOf));
  return cuts.reduce((best, cut) => (widest(cut) < widest(best) ? cut : best));
}

export function labelsFor(wishes: readonly LabelWish[], { width, height }: Size, font: number, taken: readonly { x: number; y: number; r: number }[] = []): Label[] {
  const done: Label[] = [];
  for (const { id, text, x, y, away, isBeside } of wishes) {
    const lines = linesOf(text);
    const size = { width: Math.max(...lines.map(lengthOf)) * font * 0.6 + font * 1.1, height: lines.length * font * (isArabic(text) ? 1.45 : 1.16) + font * 0.4 };
    // A name on its land only moves a little. Farther away it would seem to belong to a neighbour.
    const [side, up] = isBeside ? [away + size.width / 2, away + size.height / 2] : [size.width * 0.16, size.height * 0.55];
    const spots = [...(isBeside ? [] : [[x, y]]), [x, y + up], [x, y - up], [x + side, y], [x - side, y], ...(isBeside ? [] : [[x + side, y + up], [x - side, y + up], [x + side, y - up], [x - side, y - up]])];
    for (const [a, b] of spots) {
      const middle = { x: Math.min(width - size.width / 2 - 3, Math.max(size.width / 2 + 3, a)), y: Math.min(height - size.height / 2 - 3, Math.max(size.height / 2 + 3, b)) };
      const isFree = done.every((one) => Math.abs(one.x - middle.x) * 2 >= one.width + size.width || Math.abs(one.y - middle.y) * 2 >= one.height + size.height)
        && taken.every((one) => (one.x === x && one.y === y && !isBeside) || Math.abs(one.x - middle.x) >= one.r + size.width / 2 || Math.abs(one.y - middle.y) >= one.r + size.height / 2);
      if (!isFree) continue;
      done.push({ id, lines, ...middle, ...size });
      break;
    }
  }
  return done;
}
