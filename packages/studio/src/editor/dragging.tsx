// Carrying a picture from the library to the game, and from place to place inside it.
import { useCallback, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { Resource } from '@zero1/core';
import { Picture } from '@zero1/engine-sdk';
import { useCarry } from '../carry.ts';

/** Before which picture of which slot. */
export interface Place {
  slotId: string;
  index: number;
}
/** `stage` is the preview of the game. */
export type Over = Place | 'stage' | null;

export interface Flight {
  resource: Resource;
  /** Null when it comes from the library. */
  from: Place | null;
  over: Over;
}

export interface PictureDrag {
  flight: Flight | null;
  start(event: ReactPointerEvent<HTMLElement>, resource: Resource, from?: Place): void;
  /** The picture under the pointer. Render it anywhere. */
  ghost: ReactNode;
}

function placeUnder(root: HTMLElement, x: number, y: number): Over {
  const inside = ({ left, right, top, bottom }: DOMRect) => x >= left && x <= right && y >= top && y <= bottom;
  for (const slot of root.querySelectorAll<HTMLElement>('[data-slot]')) {
    if (!inside(slot.getBoundingClientRect())) continue;
    const rtl = getComputedStyle(slot).direction === 'rtl';
    // How many pictures come before the pointer, in reading order.
    const index = [...slot.querySelectorAll('[data-tile]')].filter((tile) => {
      const { left, width, top, bottom } = tile.getBoundingClientRect();
      if (y > bottom) return true;
      const middle = left + width / 2;
      return y >= top && (rtl ? x < middle : x > middle);
    }).length;
    return { slotId: slot.dataset.slot!, index };
  }
  const stage = root.querySelector('[data-stage]');
  return stage && inside(stage.getBoundingClientRect()) ? 'stage' : null;
}

export function usePictureDrag(root: RefObject<HTMLElement | null>, onDrop: (flight: Flight) => void): PictureDrag {
  const carry = useCarry(root);
  const [flight, setFlight] = useState<Flight | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const at = useRef({ x: 0, y: 0 });
  const latest = useRef(onDrop);
  useLayoutEffect(() => {
    latest.current = onDrop;
  });

  const place = () => {
    if (ghost.current) ghost.current.style.transform = `translate(${at.current.x}px, ${at.current.y}px)`;
  };
  useLayoutEffect(place, [flight]);

  const start = useCallback(
    (event: ReactPointerEvent<HTMLElement>, resource: Resource, from: Place | null = null) => {
      let now: Flight | null = null;
      carry(event, {
        move(x, y) {
          at.current = { x, y };
          const over = root.current ? placeUnder(root.current, x, y) : null;
          if (now && JSON.stringify(now.over) === JSON.stringify(over)) return place();
          now = { resource, from, over };
          setFlight(now);
        },
        end: () => setFlight(null),
        drop: () => now && latest.current(now),
      });
    },
    [carry, root],
  );

  return {
    flight,
    start,
    ghost:
      flight &&
      createPortal(
        <div ref={ghost} className="ed-ghost" data-scene={flight.resource.kind === 'background' || undefined} data-away={flight.over === null || undefined}>
          <Picture resource={flight.resource} still alt="" />
        </div>,
        document.body,
      ),
  };
}
