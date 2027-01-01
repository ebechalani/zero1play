// A pattern can be heard as well: every kind of bead has its own tone, and a string that is whole plays them all.
import { useCallback, useEffect, useEffectEvent } from 'react';
import { countRate, useAudio } from '@zero1/audio';
import { useLater, type StageEnv } from '@zero1/engine-sdk';
import { hopTime } from './moves.ts';

/** Do, mi, so and the high do: they sound good in any order. */
const CHORD = [0, 2, 4, 7];

/** Plays the tone of a bead. The same picture always sounds the same. */
export function useTones(cells: readonly string[]) {
  const audio = useAudio();
  return useCallback((id: string) => audio.sfx('count', { rate: countRate(CHORD[[...new Set(cells)].indexOf(id)] ?? 0) }), [audio, cells]);
}

/** Milliseconds. First the last bead lands and its name is said, then the string sings, and only then the round is over. */
const BEFORE = 600;
const STEP = 150;
const AFTER = 300;
/** A shown solution goes on soon, so its song may not take longer than this. */
const SHORT = 1900;
/** After every repetition the song takes a breath, so that the rule can be heard. Measured in steps. */
const BREATH = 0.7;

/**
 * Lets the string sing once, as soon as it is whole. `sing` is called for one bead after the other, and `onEnd` when all
 * of them have sung. Behind a menu it is silent, and goes on afterwards.
 */
export function useSong(isWhole: boolean, { count, unit, env: { speed, held, reveal } }: { count: number; unit: number; env: Pick<StageEnv, 'speed' | 'held' | 'reveal'> }, sing: (index: number) => void, onEnd: () => void) {
  const { later } = useLater(held);
  const singNow = useEffectEvent(sing);
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    if (!isWhole) return;
    const beats = Array.from({ length: count }, (_, i) => i + Math.floor(i / unit) * BREATH);
    const last = beats[count - 1];
    const step = reveal ? Math.min(STEP / speed, (SHORT - BEFORE - hopTime(speed)) / last) : STEP / speed;
    const stops = beats.map((beat, index) => later(() => singNow(index), BEFORE + beat * step));
    stops.push(later(() => end(), BEFORE + last * step + hopTime(speed) + AFTER));
    return () => stops.forEach((stop) => stop());
  }, [isWhole, count, unit, speed, reveal, later]);
}
