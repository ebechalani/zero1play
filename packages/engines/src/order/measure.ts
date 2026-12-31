// How wide words are. The cards of a sentence are as wide as their words, so this has to be known before they are laid out.
import { useEffect, useReducer } from 'react';

let pen: CanvasRenderingContext2D | null = null;

/** Width of a word, measured in the height of its letters. */
export function widthInLetters(text: string): number {
  pen ??= document.createElement('canvas').getContext('2d')!;
  const root = getComputedStyle(document.documentElement);
  pen.font = `${root.getPropertyValue('--font-weight-semibold') || 600} 100px ${root.getPropertyValue('--font-display') || 'sans-serif'}`;
  return pen.measureText(text).width / 100;
}

/** Renders again when the real letters have arrived, which are wider than those that stood in for them. */
export function useLetters() {
  const [, again] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    document.fonts?.addEventListener('loadingdone', again);
    return () => document.fonts?.removeEventListener('loadingdone', again);
  }, []);
}
