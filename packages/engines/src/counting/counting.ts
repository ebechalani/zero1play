// Counting has its own pace: steps that follow each other, and numbers that are said.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { StageApi } from '@zero1/engine-sdk';

interface StepsOptions {
  /** Another one starts again at 0. */
  of: unknown;
  /** How many steps there are. 0 while there is nothing to show. */
  count: number;
  /** Milliseconds between two steps. 0 takes them all at once. */
  every: number;
  /** Milliseconds before the first one. */
  delay?: number;
  /** Stands still, for example while a menu is open. */
  isWaiting?: boolean;
  onStep?(step: number): void;
}

/** Goes from 0 to `count`, one step after the other. */
export function useSteps({ of, count, every, delay = every, isWaiting = false, onStep }: StepsOptions): number {
  const [seen, setSeen] = useState({ of, step: 0 });
  /** How long it has been going on, without the breaks. */
  const spent = useRef({ of, ms: 0 });
  const step = every === 0 ? count : Math.min(count, seen.of === of ? seen.step : 0);
  const take = useEffectEvent(() => {
    setSeen({ of, step: step + 1 });
    onStep?.(step + 1);
  });
  useEffect(() => {
    if (spent.current.of !== of) spent.current = { of, ms: 0 };
    if (isWaiting || step >= count) return;
    const since = performance.now();
    // Every step has its time from the beginning on. A slow computer catches up, instead of being later with every step.
    const timer = setTimeout(take, Math.max(0, delay + step * every - spent.current.ms));
    return () => {
      clearTimeout(timer);
      spent.current.ms += performance.now() - since;
    };
  }, [of, step, count, every, delay, isWaiting]);
  return step;
}

/** The pace of the answer. It begins after the first words of the companion, and since it stays for a few seconds only, it cannot take longer, however slow everything else is. */
export const tellingPace = (count: number, speed: number) => ({ delay: 1600, every: Math.min(480 / speed, 4400 / count) });

/** How many numbers may be on their way to the voice. */
const IN_LINE = 2;

/**
 * Says numbers as fast as a child counts: a new one cuts off the one before. Only the companion
 * is never cut off. While it talks, the newest number waits, and all the others are forgotten,
 * also the newest one when a menu opens (`isHeld`) or the round is over.
 */
export function useNumberVoice(api: Pick<StageApi, 'say'>, isHeld: boolean) {
  const line = useRef({ length: 0, newest: null as number | null });
  useEffect(() => {
    const { current } = line;
    return () => void (current.newest = null);
  }, [isHeld]);
  function say(value: number) {
    const { current } = line;
    if (current.length >= IN_LINE) return void (current.newest = value);
    current.length++;
    void api.say(String(value)).finally(() => {
      current.length--;
      const next = current.newest;
      current.newest = null;
      if (next !== null) say(next);
    });
  }
  return {
    say,
    /** The last words of a round. No number cuts them off. */
    sayLast(words: string) {
      line.current = { length: IN_LINE, newest: null };
      return api.say(words);
    },
  };
}

/** Somebody plays with keys. Every round is a new stage, so this is remembered outside of it. */
let hasKeys = false;
/** For the element around everything. */
export const WATCH_KEYS = {
  onKeyDownCapture: () => void (hasKeys = true),
  onPointerDownCapture: () => void (hasKeys = false),
};

/** What had the focus is gone with the last round. Whoever plays with keys goes on where the new one begins, and nobody else needs to see it. */
export function useFirstFocus(stage: RefObject<Element | null>, isReady: boolean, first: string): void {
  const enter = useEffectEvent(() => {
    if (hasKeys && document.activeElement === document.body) stage.current!.querySelector<HTMLElement>(first)?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (isReady) enter();
  }, [isReady]);
}

/** Pictures are much smaller than fingers. Whoever touches the table beside a thing means it, too. */
const REACH = { share: 0.85, least: 44 };

/** The thing that a finger means: the nearest one within reach. */
export function thingAt(table: Element, { clientX, clientY }: { clientX: number; clientY: number }): number | null {
  let best: number | null = null;
  let shortest = Infinity;
  for (const element of table.querySelectorAll<HTMLElement>('[data-thing]')) {
    // It is still on its way to the table.
    if (getComputedStyle(element).pointerEvents === 'none') continue;
    const { left, top, width, height } = element.getBoundingClientRect();
    const away = Math.hypot(clientX - left - width / 2, clientY - top - height / 2);
    if (away >= shortest || away > Math.max(REACH.least, width * REACH.share)) continue;
    best = Number(element.dataset.thing);
    shortest = away;
  }
  return best;
}
