import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useLater } from '@zero1/engine-sdk';
import type { PicturedInstrument } from '../kit/music/index.ts';

export interface Take {
  pitch: number;
  instrument: PicturedInstrument;
  /** Milliseconds since the first note. */
  at: number;
}

/** Enough for a long song, and never so much that a tablet gets slow. */
const MOST = 300;
/** Nobody wants to wait for the end of a long thought. */
const LONGEST_WAIT = 2500;

/** Remembers what is played, and plays it again. */
export function useRecorder({ isPaused, speed, onNote }: { isPaused: boolean; speed: number; onNote(take: Take, index: number): void }) {
  const [state, setState] = useState<'idle' | 'recording' | 'playing'>('idle');
  const [takes, setTakes] = useState<readonly Take[]>([]);
  const last = useRef(0);

  const note = useEffectEvent(onNote);
  // Behind a menu the music stands still, and then it goes on where it was.
  const { later, forgetAll } = useLater(isPaused);
  const isPlaying = state === 'playing';
  useEffect(() => {
    if (!isPlaying) return;
    takes.forEach((take, index) => later(() => note(take, index), take.at / speed));
    later(() => setState('idle'), ((takes.at(-1)?.at ?? 0) + 700) / speed);
    return forgetAll;
  }, [isPlaying, takes, speed, later, forgetAll]);

  return {
    state,
    takes,
    record: () => (setTakes([]), setState('recording')),
    play: () => setState('playing'),
    stop: () => setState('idle'),
    clear: () => (setTakes([]), setState('idle')),
    /** `time` in milliseconds, on any clock that goes forward. */
    add(pitch: number, instrument: PicturedInstrument, time: number) {
      if (state !== 'recording' || takes.length >= MOST) return;
      const before = takes.at(-1);
      setTakes([...takes, { pitch, instrument, at: before ? before.at + Math.min(LONGEST_WAIT, Math.max(0, time - last.current)) : 0 }]);
      last.current = time;
    },
  };
}
