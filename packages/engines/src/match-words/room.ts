// How to share a stage between pictures and words, so that all of them are easy to
// recognise. Pictures are square, but a word can lie on a shorter or a longer capsule.
// All sizes are pixels, a shape is width divided by height.
import { useEffect, useReducer, type RefObject } from 'react';
import { planStage, useStageSize, type Pieces, type Size } from '@zero1/engine-sdk';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** From the shortest to the longest capsule. It is always a One: longer than high. */
const shapes = (shortest: number, longest: number) => Array.from({ length: Math.round((longest - shortest) / 0.2) + 1 }, (_, i) => shortest + i * 0.2);

/** The room for a stage. Asks again when the real letters have arrived: they are wider than those that stood in for them. */
export function useRoom(ref: RefObject<HTMLElement | null>): Size {
  const [, again] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    document.fonts?.addEventListener('loadingdone', again);
    return () => document.fonts?.removeEventListener('loadingdone', again);
  }, []);
  return useStageSize(ref);
}

/* ---------- Letters ---------- */

/** What a text needs, measured in the size of its letters. */
interface Text {
  /** Its width on one line, and on two when it is broken in its best place. */
  whole: number;
  halves: number;
  /** The height of a line. */
  line: number;
}

let pen: CanvasRenderingContext2D | null = null;

function measure(text: string): Text {
  pen ??= document.createElement('canvas').getContext('2d')!;
  const isArabic = /\p{Script=Arabic}/u.test(text);
  pen.font = `${isArabic ? 700 : 600} 100px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display')}`;
  const widthOf = (words: string[]) => pen!.measureText(words.join(' ')).width / 100;
  const words = text.split(' ');
  const whole = widthOf(words);
  const breaks = words.slice(1).map((_, i) => Math.max(widthOf(words.slice(0, i + 1)), widthOf(words.slice(i + 1))));
  // Vowel marks need higher lines.
  return { whole, halves: Math.min(whole, ...breaks), line: isArabic ? 1.56 : 1.15 };
}

/** What the round ends of a capsule take away from its width, as a share of its height. */
const ENDS = 0.34;
/** Two lines reach further up and down, where the ends are rounder. */
const ENDS_OF_TWO = 0.46;
/** The height that is left for the text. A low capsule has nothing to give away. The style sheet says the same. */
const inside = (height: number) => height * 0.945 - 2 * clamp((height - 52) / 2, 0, height * 0.06);

/** How big the letters of a text will be on a capsule. `FitText` takes one line or two, whatever makes them bigger. */
function letterSize({ whole, halves, line }: Text, { width, height }: Size): number {
  // They would like to have this size, which the style sheet knows as well.
  const wish = Math.max(height * 0.44, Math.min(height * 0.56, 20));
  const lines = inside(height) / line;
  return Math.min(wish, Math.max(Math.min(lines, (width - ENDS * height) / whole), Math.min(lines / 2, (width - ENDS_OF_TWO * height) / halves)));
}

/* ---------- Which plan is best ---------- */

interface Plan {
  picture: number;
  word: Size;
}

/** Smaller letters make the best picture worthless. */
const READABLE = 18.5;
/** With sizes like these nobody has to look twice, not even on a phone. */
const EASY = { letters: 26, picture: 110 };
/** And bigger than this, on a tablet, nothing is easier. */
const IDEAL = { letters: 60, picture: 340 };

const contentment = (size: number, easy: number, ideal: number) => (size < easy ? size / easy / 2 : 0.5 + clamp((size - easy) / (ideal - easy), 0, 1) / 2);

/** The best plan for these words. Of equally good ones the first wins. */
function bestOf<P extends Plan>(plans: P[], words: readonly string[], growth: number): P {
  const texts = words.map(measure);
  let [best, bestScore] = [plans[0], -Infinity];
  for (const plan of plans) {
    const letters = Math.min(...texts.map((text) => letterSize(text, plan.word)));
    const scores = [contentment(letters, EASY.letters, IDEAL.letters * growth), contentment(plan.picture, EASY.picture, IDEAL.picture * growth)];
    // What is harder to recognise counts most.
    const score = Math.min(...scores) + (scores[0] + scores[1]) * 0.1 - Math.max(0, READABLE - letters);
    if (score > bestScore + 0.0002) [best, bestScore] = [plan, score];
  }
  return best;
}

/** On a whiteboard everything grows with the stage, like in `StageLayout` and `RopeBoard`. */
const growthOf = ({ width, height }: Size) => Math.max(1, Math.min(width, height) / 640);

/* ---------- The three stages of this game ---------- */

/**
 * One picture and words to choose from, or one word and pictures to choose from: the
 * halves of a `StageLayout`, which measures its room in the same way.
 */
export function planChoosing(size: Size, scale: number, words: readonly string[], asksForWord: boolean, choices: number) {
  const gap = clamp(Math.min(size.width, size.height) * 0.028, 10, 28);
  const room = { width: size.width - 24, height: size.height - 24, gap, padding: gap };
  const big = (half: Pieces) => ({ ...half, max: half.max * scale });
  const plans = shapes(2, 5).flatMap((aspect) => {
    const [question, tray]: [Pieces, Pieces] = asksForWord ? [{ count: 1, max: 380 }, { count: choices, max: 340, aspect }] : [{ count: 1, max: 560, aspect }, { count: choices, max: 230 }];
    return (['column', 'row'] as const).map((direction) => {
      const plan = planStage(room, big(question), big(tray), direction);
      const [picture, word] = asksForWord ? [plan.question, plan.tray] : [plan.tray, plan.question];
      return { direction, question, tray, picture: picture.width, word };
    });
  });
  return bestOf(plans, words, scale * growthOf(size));
}

/** Pixels at both ends of a word that the letters leave free, because a rope is tied to one of them. The style sheet says the same. */
const SOCKET = 12;

/** For a `RopeBoard`: the shape of the words in a column beside pictures. The numbers are those of the board. */
export function shapeBesidePictures(size: Size, scale: number, words: readonly string[]): number {
  const [width, height] = [size.width - 24, size.height - 24];
  const rows = words.length;
  const gap = clamp((height / rows) * 0.14, 6, 32);
  const growth = scale * growthOf(size);
  const plans = shapes(1.8, 8).map((shape) => {
    const row = Math.min(170 * growth, (height - gap * (rows - 1)) / rows, (width * 0.74) / (1 + shape));
    // The round ends of a high capsule are more than enough.
    const lost = Math.max(0, 2 * SOCKET - ENDS * row);
    return { picture: row, word: { width: row * shape - lost, height: row }, shape };
  });
  return bestOf(plans, words, growth).shape;
}

/** Height of the word below the picture and how far it covers the ring, as shares of the ring. */
const FOOT = 0.42;
const OVERLAP = 0.1;

/** A picture on top of its word, as big as the room allows. */
export function planPair(size: Size, scale: number, word: string) {
  const [width, height] = [size.width - 32, size.height - 32];
  const growth = scale * growthOf(size);
  const plans = shapes(2.4, 4.4).map((shape) => {
    const picture = Math.floor(Math.max(0, Math.min(width / (shape * FOOT), height / (1 + FOOT - OVERLAP), 400 * growth)));
    return { picture, word: { width: Math.floor(picture * FOOT * shape), height: Math.floor(picture * FOOT) }, overlap: Math.round(picture * OVERLAP) };
  });
  return bestOf(plans, [word], growth);
}
