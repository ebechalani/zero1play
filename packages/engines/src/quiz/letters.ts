// How wide words are. Questions can be long or short, so their letters are chosen before anything is drawn.
import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '@zero1/core';
import type { Measure } from './room.ts';

let pen: CanvasRenderingContext2D | null = null;

/** The same as in quiz.css. Arabic needs room for its marks above and below. */
export const lineHeightOf = (lang: Lang) => (lang === 'ar' ? 1.6 : 1.22);

/** Measures texts in the height of their letters, and changes when the real letters have arrived. */
export function useMeasure(): Measure {
  const [round, again] = useState(0);
  useEffect(() => {
    const arrived = () => again((count) => count + 1);
    document.fonts?.addEventListener('loadingdone', arrived);
    return () => document.fonts?.removeEventListener('loadingdone', arrived);
  }, []);
  return useCallback(
    (text: string) => {
      pen ??= document.createElement('canvas').getContext('2d')!;
      const root = getComputedStyle(document.documentElement);
      pen.font = `${root.getPropertyValue('--font-weight-semibold') || 600} 100px ${root.getPropertyValue('--font-display') || 'sans-serif'}`;
      return pen.measureText(text).width / 100;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- other letters have other widths
    [round],
  );
}
