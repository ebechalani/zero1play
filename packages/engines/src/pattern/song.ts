// A pattern can be heard as well: every kind of bead has its own tone, and a string that is whole plays them all.
import { useCallback, useEffect, useEffectEvent } from 'react';
import { countRate, useAudio } from '@zero1/audio';
import { hopTime } from './moves.ts';

/** Do, mi, so and the high do: they sound good in any order. */
const CHORD = [0, 2, 4, 7];

/** Plays the tone of a bead. The same picture always sounds the same. */
export function useTones(cells: readonly string[]) {
  const audio = useAudio();
  return useCallback((id: string) => audio.sfx('count', { rate: countRate(CHORD[[...new Set(cells)].indexOf(id)] ?? 0) }), [audio, cells]);
}

/** Milliseconds. A solved round is celebrated for one and a half seconds or longer, and the last bead has landed before. */
const BEFORE = 300;
const STEP = 118;
const END = 1480;
/** After every repetition the song takes a breath, so that the rule can be heard. Measured in steps. */
const BREATH = 0.7;

/** Lets the string sing once, as soon as it is whole. `sing` is called for one bead after the other. */
export function useSong(isWhole: boolean, { count, unit, speed }: { count: number; unit: number; speed: number }, sing: (index: number) => void) {
  const singNow = useEffectEvent(sing);
  useEffect(() => {
    if (!isWhole) return;
    const beats = Array.from({ length: count }, (_, i) => i + Math.floor(i / unit) * BREATH);
    const step = Math.min(STEP / speed, (END - BEFORE - hopTime(speed)) / beats[count - 1]);
    const timers = beats.map((beat, index) => setTimeout(() => singNow(index), BEFORE + beat * step));
    return () => timers.forEach(clearTimeout);
  }, [isWhole, count, unit, speed]);
}
