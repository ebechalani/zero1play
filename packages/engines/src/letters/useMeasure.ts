// How wide words are, so that their letters can be as large as the board allows.
import { useCallback, useEffect, useState } from 'react';

let pen: CanvasRenderingContext2D | null = null;

/** Measures a text in the height of its letters. Changes when the real letters have arrived. */
export function useMeasure(): (text: string) => number {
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
