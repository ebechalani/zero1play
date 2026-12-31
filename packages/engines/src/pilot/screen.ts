// Small helpers for what happens on the screen sixty times a second.
import { useRef, type RefObject } from 'react';
import type { StageApi } from '@zero1/engine-sdk';
import { DT } from './flight.ts';

export const move = (element: RefObject<HTMLElement | SVGElement | null>, transform: string) => {
  if (element.current) element.current.style.transform = transform;
};

/** Seconds between two puffs of an engine. */
const PUFF = 0.16;

/** An engine is a row of soft puffs. Call it with every step of the clock. */
export function usePuffs(api: StageApi) {
  const left = useRef(0);
  return (runs: boolean, volume = 1) => {
    left.current = Math.max(0, left.current - DT);
    if (!runs || left.current > 0) return;
    left.current = PUFF;
    api.note(45, { instrument: 'shaker', seconds: 0.12, volume: 0.35 * volume });
  };
}
