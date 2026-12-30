import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from 'react';
import type { Expression } from '@zero1/core';
import type { Translatable } from '@zero1/i18n';
import { useApp } from '@zero1/runtime';
import { useSpeak } from '../../app/sound.ts';
import { PLACE_IDS, PLACES, type PlaceId } from './places.ts';

/* ---------- talking ---------- */

export type Friend = 'zero' | 'one';
/** What can light up while somebody talks about it. */
export type Spot = PlaceId | 'carry';

/** Something that Zero or One says. */
export interface Line {
  who: Friend;
  text: Translatable;
  /** Whom it is said to. A voice from the internet must not learn the name, and says something else. */
  to?: { name: string; toStrangers: Translatable };
  about?: Spot;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Without a voice a line stays this long: time to look at the place, or to read. */
const SILENT = 2600;
const BREATH = 300;

/** Says one line after the other. Whoever talks can be interrupted at any moment. */
export function useTalk() {
  const { audio } = useApp();
  const speak = useSpeak();
  const [line, setLine] = useState<Line | null>(null);
  const turn = useRef(0);
  const isTalking = useRef(false);

  const hush = useCallback(() => {
    turn.current++;
    if (isTalking.current) audio.stopVoice();
    isTalking.current = false;
    setLine(null);
  }, [audio]);
  useEffect(() => hush, [hush]);

  const say = useCallback(
    async (lines: Line[]) => {
      const own = ++turn.current;
      isTalking.current = true;
      for (const next of lines) {
        setLine(next);
        const by = await (next.to ? speak(next.text, { name: next.to.name }, next.to.toStrangers) : speak(next.text));
        if (turn.current !== own) return;
        await pause(by === 'none' ? SILENT : BREATH);
        if (turn.current !== own) return;
      }
      isTalking.current = false;
      setLine(null);
    },
    [speak],
  );
  return { line, say, hush };
}

/** Zero greets and names every place while it lights up. */
export const tour = (greeting: Line): Line[] => [greeting, ...PLACE_IDS.map((id): Line => ({ who: 'zero', text: PLACES[id].says, about: id }))];

/** How long somebody has to stay at a thing before its name is spoken. */
const DWELL = 650;

/**
 * Notices when somebody comes near: with the mouse, a finger or the Tab key. Whoever
 * stays for a moment hears the name, unless somebody else is talking.
 */
export function useNear(name: Translatable, quiet: boolean) {
  const speak = useSpeak();
  const [isNear, setNear] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const come = (stays: boolean) => {
    setNear(true);
    clearTimeout(timer.current);
    if (stays && !quiet) timer.current = window.setTimeout(() => void speak(name), DWELL);
  };
  const leave = () => {
    setNear(false);
    clearTimeout(timer.current);
  };
  const handlers = {
    // A finger is on its way to choose; the name comes with the choice.
    onPointerEnter: (event: PointerEvent) => come(event.pointerType === 'mouse'),
    onPointerLeave: leave,
    onFocus: (event: FocusEvent) => {
      if (event.currentTarget.matches(':focus-visible')) come(true);
    },
    onBlur: leave,
  };
  return { isNear, leave, handlers };
}

/* ---------- looking around ---------- */

type Look = [x: number, y: number];
export interface Mood {
  expression: Expression;
  look?: Look;
}
type Moods = Record<Friend, Mood>;
const CALM: Moods = { zero: { expression: 'idle' }, one: { expression: 'idle' } };

const oneOf = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** What the two do when nothing happens. `side` is 1 when Zero stands on the left, otherwise -1. */
const pastimes = (side: number): [Moods, ms: number][] => [
  [{ zero: { expression: 'waving' }, one: { expression: 'idle', look: [-side, 0] } }, 2600],
  [{ zero: { expression: 'idle', look: [side, 0] }, one: { expression: 'waving' } }, 2600],
  [{ zero: { expression: 'idle', look: [side, 0] }, one: { expression: 'idle', look: [-side, 0] } }, 1900],
  [{ zero: { expression: 'idle', look: [0.5, 0.75] }, one: { expression: 'idle', look: [-0.5, 0.75] } }, 1700],
  [{ zero: { expression: 'idle', look: [-0.5, -1] }, one: { expression: 'idle', look: [-0.75, -0.75] } }, 1900],
];

/** Zero and One look at each other, at the clouds and at the big button, and wave now and then. */
export function useLife(active: boolean, side: number): Moods {
  const [moods, setMoods] = useState(CALM);
  useEffect(() => {
    if (!active) return setMoods(CALM);
    let timer = 0;
    const rest = () => {
      setMoods(CALM);
      timer = window.setTimeout(act, 1800 + Math.random() * 3200);
    };
    const act = () => {
      const [next, time] = oneOf(pastimes(side));
      setMoods(next);
      timer = window.setTimeout(rest, time);
    };
    timer = window.setTimeout(act, 2600);
    return () => clearTimeout(timer);
  }, [active, side]);
  return moods;
}

const towards = (from: Element, to: Element): Look => {
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()];
  const [x, y] = [b.left + b.width / 2 - (a.left + a.width / 2), b.top + b.height / 2 - (a.top + a.height * 0.45)];
  const far = Math.hypot(x, y) || 1;
  return [x / far, y / far];
};

/** Both look at what lights up, wherever this window shows it. */
export function useGaze(root: RefObject<HTMLElement | null>, spot: Spot | null): Record<Friend, Look> | null {
  const [gaze, setGaze] = useState<Record<Friend, Look> | null>(null);
  useEffect(() => {
    const [target, zero, one] = [`.home-${spot}`, '.home-zero', '.home-one'].map((name) => root.current?.querySelector(name));
    setGaze(target && zero && one ? { zero: towards(zero, target), one: towards(one, target) } : null);
  }, [root, spot]);
  return gaze;
}
