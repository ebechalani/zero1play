// How much room words need. Nothing is ever written smaller than children can read.
import { useEffect, useState } from 'react';
import type { Size } from '@zero1/engine-sdk';

/** The smallest letters in pixels. */
export const READABLE = 18.5;

/** What a text needs, measured in the size of its letters. */
interface TextSize {
  /** Its width on one line, and on two when it is broken in its best place. */
  whole: number;
  halves: number;
  /** Height of a line. Vowel marks need higher ones. */
  line: number;
}

/** A capsule for a word: how much its round ends and its edges add, in sizes of the letters. */
const ENDS = { 1: 1.35, 2: 1.9 };
const EDGES = 0.5;

/** The size of the capsule that holds any of these texts on one line or on two. */
type Pen = (texts: readonly string[], letters: number, lines: 1 | 2) => Size;

function createPen(): Pen {
  const context = document.createElement('canvas').getContext('2d')!;
  const root = getComputedStyle(document.documentElement);
  // With the letters for dyslexia, words stand further apart.
  const space = (parseFloat(root.wordSpacing) || 0) / (parseFloat(root.fontSize) || 16);

  const measure = (text: string): TextSize => {
    const isArabic = /\p{Script=Arabic}/u.test(text);
    context.font = `${isArabic ? 700 : 600} 100px ${root.getPropertyValue('--font-display') || 'sans-serif'}`;
    const widthOf = (part: string) => context.measureText(part).width / 100 + (part.split(' ').length - 1) * space;
    const whole = widthOf(text);
    const breaks = [...text.matchAll(/[ -]/g)].map(({ index }) => Math.max(widthOf(text.slice(0, index + 1).trimEnd()), widthOf(text.slice(index + 1))));
    return { whole, halves: Math.min(whole, ...breaks), line: isArabic ? 1.56 : 1.15 };
  };

  return (texts, letters, lines) => {
    const sizes = texts.map(measure);
    const width = Math.max(0, ...sizes.map(({ whole, halves }) => (lines === 1 ? whole : halves)));
    const line = Math.max(1.15, ...sizes.map((size) => size.line));
    return { width: Math.ceil((width + ENDS[lines]) * letters), height: Math.ceil((lines * line + EDGES) * letters) };
  };
}

/** Another pen whenever letters have arrived: the real ones are wider than those that stood in for them. */
export function usePen(): Pen {
  const [pen, setPen] = useState(createPen);
  useEffect(() => {
    const change = () => setPen(createPen);
    document.fonts?.addEventListener('loadingdone', change);
    return () => document.fonts?.removeEventListener('loadingdone', change);
  }, []);
  return pen;
}
