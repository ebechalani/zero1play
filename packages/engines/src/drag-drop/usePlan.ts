// Measures the stage and everything that is written in it, and finds the best plan for both.
import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { Lang } from '@zero1/core';
import type { Size, StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { DragRound } from './logic.ts';
import { bestPlan, settingsOf, type Plan } from './shapes.ts';

/** Vowel marks need more room between two lines. */
export const lineHeightOf = (lang: Lang) => (lang === 'ar' ? 1.5 : 1.15);

/** `size` is that of `box`, the whole stage. Null until it was measured. */
export function usePlan(box: RefObject<HTMLElement | null>, size: Size, { mode, targets, pieces }: DragRound, { resource, scale, showWords }: StageEnv): Plan | null {
  const { t, lang } = useLocale();
  /** How often letters arrived. Words are measured again with the real ones. */
  const [fonts, setFonts] = useState(0);
  useEffect(() => {
    const again = () => setFonts((count) => count + 1);
    document.fonts?.addEventListener('loadingdone', again);
    return () => document.fonts?.removeEventListener('loadingdone', again);
  }, []);

  return useMemo(() => {
    const { width, height } = size;
    if (width === 0) return null;
    // On its word a picture must not carry its name.
    const named = showWords && mode !== 'words';
    const written = mode === 'words' ? targets : named ? [...targets, ...pieces] : [];
    const settings = settingsOf(written.map(({ resourceId }) => t(resource(resourceId)?.name)), getComputedStyle(box.current!).fontFamily, lineHeightOf(lang));
    return bestPlan({ mode, room: { width, height }, scale, places: targets.length, pieces: pieces.length, named, settings });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `fonts` changes what a word measures
  }, [box, size, fonts, mode, targets, pieces, resource, showWords, scale, t, lang]);
}
