// Who speaks when. Questions are read by themselves, and with every answer its card hops, so that nobody has to
// be able to read. A touch is always heard first: then the reading stops.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { stripTashkeel } from '@zero1/core';
import type { StageApi, StageEnv } from '@zero1/engine-sdk';

/** Milliseconds: before the reading begins, and between two texts. */
const BEGINNING = 600;
const BREATH = 160;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface ReaderOptions {
  /** The question first, then its answers. */
  parts: readonly string[];
  /** Reads by itself as soon as the round begins. */
  isAuto: boolean;
  /** There is still something to answer, and nobody pressed pause. */
  isOpen: boolean;
  speed: number;
  api: Pick<StageApi, 'say'>;
}

export interface Reader {
  /** Which part is being read, or null. */
  at: number | null;
  read(): void;
  stop(): void;
}

export function useReader({ parts, isAuto, isOpen, speed, api }: ReaderOptions): Reader {
  const [at, setAt] = useState<number | null>(null);
  const newest = useRef(0);
  const stop = () => {
    newest.current++;
    setAt(null);
  };
  const read = async () => {
    const mine = ++newest.current;
    for (let i = 0; i < parts.length; i++) {
      setAt(i);
      const by = await api.say(parts[i]);
      if (mine !== newest.current) return;
      // No voice for this language, or no sound: the texts are there to be read.
      if (by === 'none') break;
      await wait(BREATH / speed);
      if (mine !== newest.current) return;
    }
    setAt(null);
  };
  const begin = useEffectEvent(() => void read());
  const end = useEffectEvent(stop);
  useEffect(() => {
    if (!isOpen) return;
    const timer = isAuto ? setTimeout(begin, BEGINNING / speed) : undefined;
    return () => {
      clearTimeout(timer);
      end();
    };
  }, [isOpen, isAuto, speed]);
  return { at, read: () => void read(), stop };
}

/** Milliseconds that somebody needs to read a letter, and that a slow voice needs to speak it. */
const READING = 62;
const SPEAKING = 150;

/** Says something at the end of a round. Resolves when it was heard, or, without a voice, when there was time to read it. */
export async function tell(api: Pick<StageApi, 'say'>, text: string, speed: number): Promise<void> {
  const letters = stripTashkeel(text).length;
  const told = api.say(text).then((by) => wait((by === 'none' ? 1200 + letters * READING : 1100) / speed));
  await Promise.race([told, wait(4000 + (letters * SPEAKING) / speed)]);
}

/** Somebody plays with keys. Every round is a new stage, so this is remembered outside of it. */
let hasKeys = false;

/** For the outermost element of a stage: notices whether somebody plays with keys. */
export function useKeys() {
  const ref = useRef<HTMLDivElement>(null);
  return { ref, onKeyDownCapture: () => void (hasKeys = true), onPointerDownCapture: () => void (hasKeys = false) };
}

/** Whoever plays with keys finds the focus on the first piece, whenever there are new ones. */
export function useFirstFocus(stage: { current: HTMLElement | null }, moment: unknown) {
  useEffect(() => {
    if (!moment || !hasKeys || document.activeElement !== document.body) return;
    stage.current?.querySelector<HTMLElement>('[data-first], [data-answer] button, [data-word] button')?.focus({ preventScroll: true });
  }, [stage, moment]);
}

/** Pieces pop up one after the other. Nobody can touch what is not to be seen yet. */
export function useEntrance(stage: { current: HTMLElement | null }, isReady: boolean, { reducedMotion, speed }: Pick<StageEnv, 'reducedMotion' | 'speed'>) {
  const enter = useEffectEvent(() => {
    if (reducedMotion) return;
    stage.current?.querySelectorAll('[data-pop]').forEach((piece, i) =>
      piece.animate([{ opacity: 0, transform: 'translateY(24%) scale(0.7)', pointerEvents: 'none' }, { opacity: 1, pointerEvents: 'auto', offset: 0.5 }, { transform: 'none', pointerEvents: 'auto' }], {
        duration: 340 / speed, delay: (60 + i * 45) / speed, easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)', fill: 'backwards',
      }),
    );
  });
  useEffect(() => {
    if (isReady) enter();
  }, [isReady]);
}
