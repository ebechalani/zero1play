// How much room words need below the beads. They are never written smaller than children can read.
import { useEffect, useReducer } from 'react';
import type { Size } from '@zero1/engine-sdk';
import type { WordWish } from './layout.ts';

/** The smallest letters, and how they grow with the stage. */
const SMALLEST = 18;
const SHARE = 0.029;
/** Measured in letters, as in pattern.css: both ends of a label, its upper and lower edge, and how much of it lies on the bead. */
const ENDS = 1.1;
const EDGES = 0.4;
const ON_BEAD = 0.3;

let pen: CanvasRenderingContext2D | null = null;

/** Width of a text without its label. */
function measure(text: string, letters: number): number {
  pen ??= document.createElement('canvas').getContext('2d')!;
  const root = getComputedStyle(document.documentElement);
  pen.font = `${root.getPropertyValue('--font-weight-semibold') || 600} ${letters}px ${root.getPropertyValue('--font-display') || 'sans-serif'}`;
  // With the font for dyslexia, words stand further apart.
  return pen.measureText(text).width + (text.split(' ').length - 1) * (parseFloat(root.wordSpacing) || 0);
}

/** The narrowest way to write a text on two lines. */
function onTwoLines(text: string, letters: number): number {
  const words = text.split(' ');
  const breaks = words.slice(1).map((_, i) => Math.max(...[words.slice(0, i + 1), words.slice(i + 1)].map((line) => measure(line.join(' '), letters))));
  return Math.min(measure(text, letters), ...breaks);
}

export interface Lettering extends WordWish {
  /** Size of the letters in pixels. */
  letters: number;
  /** Lines on the labels below the choices. */
  lines: 1 | 2;
}

/** Everything that can be tried, the nicest first: words below all beads, only below the choices, and there on two lines. */
export function letterings(room: Size, scale: number, onString: readonly string[], onChoices: readonly string[], lang: string): Lettering[] {
  const letters = Math.round(Math.max(SMALLEST, Math.min(room.width, room.height) * SHARE * scale));
  const line = letters * (lang === 'ar' ? 1.55 : 1.2);
  const height = (lines: number) => Math.ceil(lines * line + letters * (EDGES - ON_BEAD));
  const label = (width: number) => Math.ceil(width + letters * ENDS) + 1;
  const short = { letters, lines: 1 as const, height: height(1), choices: onChoices.map((word) => label(measure(word, letters))) };
  return [
    { ...short, cell: Math.max(...onString.map((word) => label(measure(word, letters)))) },
    { ...short, cell: 0 },
    { letters, lines: 2, height: height(2), choices: onChoices.map((word) => label(onTwoLines(word, letters))), cell: 0 },
  ];
}

/** Renders again when the real letters have arrived, which are wider than those that stood in for them. */
export function useLetters() {
  const [, again] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    document.fonts?.addEventListener('loadingdone', again);
    return () => document.fonts?.removeEventListener('loadingdone', again);
  }, []);
}
