// Measures the stage and everything that is written in it, and finds the best plan for both.
import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { Lang } from '@zero1/core';
import type { Size, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SortingRound } from './logic.ts';
import { planRoom, type Room, type Setting } from './room.ts';

/** Vowel marks need more room between two lines. */
export const lineHeightOf = (lang: Lang) => (lang === 'ar' ? 1.5 : 1.15);

/** Widths are measured for letters of this size and divided by it. */
const SAMPLE = 100;
let pen: CanvasRenderingContext2D | null | undefined;

function widthOf(word: string, font: string): number {
  pen ??= document.createElement('canvas').getContext('2d');
  if (!pen) return word.length * 0.6;
  pen.font = `600 ${SAMPLE}px ${font}`;
  // Nothing may touch the edge.
  return (pen.measureText(word).width / SAMPLE) * 1.03;
}

/** Settings on one line, and on two when every name is broken in its best place. Null when there is nothing to write. */
function settingsOf(names: readonly string[], font: string, lineHeight: number): Setting[] | null {
  const written = names.filter(Boolean);
  if (written.length === 0) return null;
  const best = written.map((name) => {
    const whole = widthOf(name, font);
    const broken = [...name.matchAll(/[ -]/g)].map(({ index }) => Math.max(widthOf(name.slice(0, index + 1).trim(), font), widthOf(name.slice(index + 1), font)));
    return [whole, Math.min(whole, ...broken)];
  });
  return [0, 1].map((i) => {
    const widths = best.map((each) => each[i]!);
    return { width: Math.max(...widths), least: Math.min(...widths), height: (i + 1) * lineHeight };
  });
}

/** `stage` is the size of `box`, the whole stage. Null until it was measured. */
export function useRoom(box: RefObject<HTMLElement | null>, stage: Size, { baskets, pieces }: SortingRound, { resource, scale, showWords, difficulty }: StageEnv): Room | null {
  const { t, lang } = useLocale();
  /** How often letters arrived. Names are measured again with the real ones. */
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    const again = () => setFonts((count) => count + 1);
    document.fonts?.addEventListener('loadingdone', again);
    return () => document.fonts?.removeEventListener('loadingdone', again);
  }, []);

  return useMemo(() => {
    if (stage.width === 0) return null;
    const font = getComputedStyle(box.current!).fontFamily;
    return planRoom({
      stage,
      scale,
      baskets: baskets.length,
      fullest: Math.max(...baskets.map(({ id }) => pieces.filter(({ basketId }) => basketId === id).length)),
      pieces: pieces.length,
      single: difficulty === 1,
      tagNames: settingsOf(baskets.map(({ label }) => t(label)), font, lineHeightOf(lang)),
      names: showWords ? settingsOf(pieces.map(({ resourceId }) => t(resource(resourceId)?.name)), font, lineHeightOf(lang)) : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fonts` changes what a name measures
  }, [box, stage, fonts, baskets, pieces, resource, scale, showWords, difficulty, t, lang]);
}
