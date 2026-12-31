// A finger, the mouse and the arrow keys steer the plane.
import { useEffect, useEffectEvent, useRef, type PointerEvent, type RefObject } from 'react';
import type { SfxName } from '@zero1/audio';
import type { Spot } from './layout.ts';
import { choose, cloudAt, isOnCraft, isTooEarly, pressKeys, steerTo, type World } from './world.ts';

const ARROWS: Record<string, Spot> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
/** They need the arrow keys themselves. */
const BUSY = 'input, select, textarea, dialog, [role="dialog"], [role="menu"], [role="radiogroup"], [role="slider"]';

export function useSteering(sky: RefObject<HTMLElement | null>, world: World, isPlaying: boolean, { sfx, onSky, onCraft }: { sfx(name: SfxName): void; onSky(at: Spot): void; onCraft(): void }) {
  /** Where a finger came down. A cloud that was tapped stays chosen while the finger only trembles. */
  const touchedAt = useRef<Spot | null>(null);
  /** Two children, two fingers: the one that came down last steers. */
  const finger = useRef(-1);
  const held = useRef(new Set<string>());

  const inSky = ({ clientX, clientY }: PointerEvent): Spot => {
    const { left, top, width } = sky.current!.getBoundingClientRect();
    const zoom = world.sky.width / width;
    return { x: (clientX - left) * zoom, y: (clientY - top) * zoom };
  };
  const flyTo = (id: number) => {
    if (!isPlaying) return;
    choose(world, id);
    sfx('whoosh');
  };

  const onArrow = useEffectEvent((event: KeyboardEvent) => {
    const isDown = event.type === 'keydown';
    if (!(event.key in ARROWS) || (isDown && (!isPlaying || (event.target instanceof Element && event.target.closest(BUSY))))) return;
    if (isDown) event.preventDefault();
    if (isDown ? held.current.has(event.key) : !held.current.has(event.key)) return;
    if (isDown) held.current.add(event.key);
    else held.current.delete(event.key);
    steer();
  });
  const steer = () => {
    const keys = [...held.current].map((key) => ARROWS[key]);
    pressKeys(world, { x: Math.sign(keys.reduce((sum, { x }) => sum + x, 0)), y: Math.sign(keys.reduce((sum, { y }) => sum + y, 0)) });
  };
  const letGo = useEffectEvent(() => {
    if (held.current.size === 0) return;
    held.current.clear();
    steer();
  });
  useEffect(() => {
    addEventListener('keydown', onArrow);
    addEventListener('keyup', onArrow);
    addEventListener('blur', letGo);
    return () => {
      removeEventListener('keydown', onArrow);
      removeEventListener('keyup', onArrow);
      removeEventListener('blur', letGo);
    };
  }, []);
  useEffect(() => {
    if (!isPlaying) letGo();
  }, [isPlaying]);

  return {
    flyTo,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (!isPlaying || event.button !== 0) return;
        // The cloud below the finger may be gone before the finger is.
        event.currentTarget.setPointerCapture(event.pointerId);
        const at = inSky(event);
        touchedAt.current = at;
        finger.current = event.pointerId;
        if (isTooEarly(world)) return onSky(at);
        const cloud = cloudAt(world, at);
        if (cloud) return flyTo(cloud.id);
        if (isOnCraft(world, at)) return onCraft();
        steerTo(world, at);
        sfx('tap');
        onSky(at);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (!isPlaying) return;
        const isHeld = event.buttons !== 0;
        // In calm mode the plane does not run after the mouse, and on its way to a cloud that was clicked it does not turn round.
        if (isHeld ? event.pointerId !== finger.current : event.pointerType !== 'mouse' || world.isStill || world.chosen !== null) return;
        const at = inSky(event);
        const start = touchedAt.current;
        if (world.chosen !== null && start && Math.hypot(at.x - start.x, at.y - start.y) < world.sky.cloud.height * 0.5) return;
        steerTo(world, at);
      },
    },
  };
}
