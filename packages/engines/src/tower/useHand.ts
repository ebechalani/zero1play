// Fingers, mice and keys. A finger takes the top ring of a stick at once: whoever moves it carries the ring,
// and whoever only tapped finds it floating, and taps the stick where it should go.
import { useEffect, useEffectEvent, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { isKeyClick, useKeys, type StageEnv } from '@zero1/engine-sdk';
import type { Plan } from './layout.ts';
import type { Tower } from './useTower.ts';

/** Pixels that a tapping finger may tremble. */
const TREMBLE = 9;
/** Milliseconds in which a click still belongs to the touch before it. */
const ECHO = 700;

interface Touch {
  id: number;
  pole: number;
  x: number;
  y: number;
  /** It took the ring just now, so letting go does not put it back. */
  isFresh: boolean;
  isPulling: boolean;
}

export function useHand({ tower, plan, stage, env, nudge }: { tower: Tower; plan: Plan | null; stage: RefObject<HTMLElement | null>; env: StageEnv; nudge(pole: number): void }) {
  const touch = useRef<Touch | null>(null);
  const endedAt = useRef(-Infinity);

  const press = (pole: number) => {
    if (tower.isLocked) return;
    if (tower.held !== null) tower.drop(pole);
    else if (!tower.pick(pole)) nudge(pole);
  };
  const focus = (pole: number) => stage.current?.querySelectorAll<HTMLElement>('.tw-pole')[pole]?.focus({ preventScroll: true });

  /** The nearest stick to a place on the screen, and that place on the stage. */
  const spotOf = ({ clientX, clientY, pointerType }: PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    // Somebody may show the whole stage bigger or smaller.
    const zoom = box.width / stage.current!.offsetWidth || 1;
    const { width, step } = plan!.ring;
    const [x, y] = [(clientX - box.left) / zoom, (clientY - box.top) / zoom - (pointerType === 'mouse' ? 0 : step * 0.8)];
    const pole = plan!.xs.reduce((best, middle, i) => (Math.abs(middle - x) < Math.abs(plan!.xs[best] - x) ? i : best), 0);
    const inside = (value: number, room: number, edge: number) => Math.min(room - edge, Math.max(edge, value));
    return { x: inside(x, stage.current!.offsetWidth, width * 0.4), y: inside(y, stage.current!.offsetHeight, step), pole };
  };

  /** The finger is gone without letting go, for example because a menu came between. */
  const lose = (event: PointerEvent<HTMLElement>) => {
    if (touch.current?.id !== event.pointerId) return;
    touch.current = null;
    tower.putBack();
  };

  const onPole = (pole: number) => ({
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0 || touch.current || tower.isLocked || !plan) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const isFresh = tower.held === null && tower.pick(pole);
      touch.current = { id: event.pointerId, pole, x: event.clientX, y: event.clientY, isFresh, isPulling: false };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const now = touch.current;
      if (now?.id !== event.pointerId || tower.held === null || tower.isLocked) return;
      if (!now.isPulling && Math.hypot(event.clientX - now.x, event.clientY - now.y) < TREMBLE) return;
      now.isPulling = true;
      const { x, y, pole } = spotOf(event);
      tower.pull(x, y);
      tower.lookAt(pole, true);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const now = touch.current;
      if (now?.id !== event.pointerId) return;
      touch.current = null;
      endedAt.current = event.timeStamp;
      if (now.isPulling) tower.drop(spotOf(event).pole);
      else if (!now.isFresh) press(now.pole);
    },
    onPointerCancel: lose,
    onLostPointerCapture: lose,
    /** Only what no finger did: a key, or a screen reader. */
    onClick(event: MouseEvent<HTMLElement>) {
      if (isKeyClick(event) || event.timeStamp - endedAt.current > ECHO) press(pole);
    },
    onFocus: () => tower.lookAt(pole),
  });

  const walk = (key: string, from: number): boolean => {
    if (key === 'ArrowLeft' || key === 'ArrowRight') focus(Math.min(2, Math.max(0, from + (key === 'ArrowLeft' ? -1 : 1))));
    else if (key === 'ArrowUp') {
      if (tower.held === null) press(from);
    } else if (key === 'ArrowDown') {
      if (tower.held !== null) press(from);
    } else if (key === 'Escape' && tower.held !== null) tower.putBack();
    else return false;
    return true;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey || tower.isLocked) return;
    const pole = [...(stage.current?.querySelectorAll('.tw-pole') ?? [])].indexOf(event.target as Element);
    if (pole >= 0 && walk(event.key, pole)) event.preventDefault();
  };
  // Whoever begins with the arrows has not chosen anything yet.
  const begin = useEffectEvent((event: globalThis.KeyboardEvent) => {
    const isFree = document.activeElement === document.body && !document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]');
    if (!isFree || tower.isLocked || !/^Arrow(Left|Right|Up|Down)$/.test(event.key)) return;
    event.preventDefault();
    focus(tower.held ?? tower.sticks.findIndex((rings) => rings.length > 0));
  });
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => begin(event);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useKeys({
    lang: env.lang,
    paused: tower.isLocked,
    signs: 'digits',
    onSign: (sign) => {
      const pole = Number(sign) - 1;
      if (!(pole >= 0 && pole < 3)) return false;
      press(pole);
    },
    onDelete: tower.undo,
  });

  return { onPole, onKeyDown };
}
