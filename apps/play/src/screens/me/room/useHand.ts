import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { Reward, RoomItem } from '@zero1/core';
import { moveTo, settle, shapeOf, spotOf, type Placed, type Point } from './placing.ts';
import type { Thing } from './things.ts';
import { placeIn, unitOf } from './units.ts';

/** What a finger or the mouse carries: a thing from the room, or a new one from the drawer. */
export interface Held {
  item: RoomItem;
  thing: Thing;
  reward: Reward;
  isNew: boolean;
}

interface HandOptions {
  view: RefObject<HTMLElement | null>;
  scene: RefObject<HTMLElement | null>;
  drawer: RefObject<HTMLElement | null>;
  /** Everything in the room, to show where a thing will land. */
  room: readonly Placed[];
  /** Somebody prefers taps. A shaking hand should not start to drag. */
  tapMode: boolean;
  onTake(held: Held): void;
  /** Pressed without travelling, on a thing or, with null, on an empty place. */
  onTap(held: Held | null, at: Point): void;
  /** Let go over the room. `corner` is where its picture was at that moment, in units of the room. */
  onDrop(held: Held, spot: Point, corner: Point): void;
  /** Let go over the drawer. */
  onAway(held: Held): void;
}

interface Hand {
  /** What is being carried. */
  held: Held | null;
  /** It is above the drawer. */
  isOverDrawer: boolean;
  /** Call it when a pointer goes down, on a thing or, with null, on an empty place. A touch that does not travel is a tap. */
  take(event: ReactPointerEvent, held: Held | null): void;
  /** The element that shows what is carried. */
  picture: RefObject<HTMLDivElement | null>;
  /** The shadow on the floor where it will stand. */
  landing: RefObject<HTMLDivElement | null>;
}

const SLACK = { mouse: 4, touch: 8, tapMode: 16 };
/** Near the edge of the window the room moves along. */
const EDGE = 64;

/** Drag things out of the drawer and around the room. */
export function useHand(options: HandOptions): Hand {
  const [held, setHeld] = useState<Held | null>(null);
  const [isOverDrawer, setOverDrawer] = useState(false);
  const picture = useRef<HTMLDivElement>(null);
  const landing = useRef<HTMLDivElement>(null);
  const newest = useRef(options);
  newest.current = options;
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const take: Hand['take'] = (event, candidate) => {
    if (event.button !== 0 || !event.isPrimary) return;
    stop.current?.();
    const { view, scene, drawer, tapMode } = newest.current;
    const frame = view.current!;
    const { pointerId, pointerType } = event;
    const start = { x: event.clientX, y: event.clientY };
    const slack = tapMode ? SLACK.tapMode : pointerType === 'mouse' ? SLACK.mouse : SLACK.touch;
    // A finger that goes along the strip of the drawer scrolls it, and takes nothing out.
    const { touchAction } = getComputedStyle(event.currentTarget);
    const isScrolling = (dx: number, dy: number) => pointerType !== 'mouse' && ((touchAction === 'pan-x' && dx > dy) || (touchAction === 'pan-y' && dy > dx));
    const scrolled = frame.scrollLeft;
    let pointer = start;
    let state: 'waiting' | 'carrying' | 'looking' = 'waiting';
    let frameRequest = 0;

    const { left, top } = scene.current!.getBoundingClientRect();
    const unit = unitOf(scene.current!);
    const shape = candidate && shapeOf(candidate.thing, candidate.item);
    const spot = candidate && spotOf(candidate.item);
    // Where its spot is, seen from the finger. A new thing is held in the middle, a little above the finger.
    const grip =
      !shape || !spot ? { x: 0, y: 0 }
      : candidate.isNew ? { x: (-(shape.left + shape.right) / 2) * unit, y: (-(shape.top + shape.bottom) / 2) * unit - (pointerType === 'mouse' ? 0 : 40) }
      : { x: left + spot.x * unit - start.x, y: top + spot.y * unit - start.y };

    const spotNow = () => placeIn(scene.current!, { x: pointer.x + grip.x, y: pointer.y + grip.y });
    const isAboveDrawer = () => {
      const box = drawer.current?.getBoundingClientRect();
      return box !== undefined && pointer.x >= box.left && pointer.x <= box.right && pointer.y >= box.top && pointer.y <= box.bottom;
    };
    const follow = () => {
      if (!candidate || !shape) return;
      picture.current?.style.setProperty('translate', `${pointer.x + grip.x + shape.left * unit}px ${pointer.y + grip.y + shape.top * unit}px`);
      const shadow = landing.current;
      if (!shadow) return;
      const target = spotOf(settle({ thing: candidate.thing, item: moveTo(candidate.item, spotNow()) }, newest.current.room));
      shadow.style.setProperty('--x', String(target.x + (shape.left + shape.right) / 2));
      shadow.style.setProperty('--y', String(target.y));
    };
    const drift = () => {
      const box = frame.getBoundingClientRect();
      const step = pointer.y > box.bottom ? 0 : pointer.x < box.left + EDGE ? -9 : pointer.x > box.right - EDGE ? 9 : 0;
      if (step) {
        frame.scrollLeft += step;
        follow();
      }
      frameRequest = requestAnimationFrame(drift);
    };

    const move = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      pointer = { x: next.clientX, y: next.clientY };
      if (state === 'waiting') {
        const [dx, dy] = [Math.abs(pointer.x - start.x), Math.abs(pointer.y - start.y)];
        if (Math.hypot(dx, dy) <= slack || (candidate?.isNew && isScrolling(dx, dy))) return;
        state = candidate ? 'carrying' : 'looking';
        if (candidate) {
          setHeld(candidate);
          newest.current.onTake(candidate);
          frameRequest = requestAnimationFrame(drift);
        }
      }
      if (state === 'looking') {
        // Fingers scroll by themselves. The mouse takes hold of the wall and pulls.
        if (pointerType === 'mouse') frame.scrollLeft = scrolled + start.x - pointer.x;
        return;
      }
      setOverDrawer(isAboveDrawer());
      follow();
    };
    const up = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      const was = state;
      finish();
      // The room can be a different one than at the beginning. Another window of the app may have furnished it as well.
      const { onTap, onDrop, onAway } = newest.current;
      if (was === 'waiting') return onTap(candidate, placeIn(scene.current!, start));
      if (was !== 'carrying' || !candidate || !shape) return;
      if (isAboveDrawer()) return onAway(candidate);
      const target = spotNow();
      onDrop(candidate, target, { x: target.x + shape.left, y: target.y + shape.top });
    };
    const cancel = (next: PointerEvent | KeyboardEvent) => {
      if ('key' in next ? next.key !== 'Escape' : next.pointerId !== pointerId) return;
      finish();
    };
    const listeners = new AbortController();
    const { signal } = listeners;
    const finish = () => {
      listeners.abort();
      cancelAnimationFrame(frameRequest);
      stop.current = null;
      setHeld(null);
      setOverDrawer(false);
    };
    stop.current = finish;
    window.addEventListener('pointermove', move, { signal });
    window.addEventListener('pointerup', up, { signal });
    window.addEventListener('pointercancel', cancel, { signal });
    window.addEventListener('keydown', cancel, { signal });
  };
  return { held, isOverDrawer, take, picture, landing };
}
