import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { BootRing, bootRing } from '../../app/BootRing.tsx';

/**
 * `wait`: the ring of index.html goes on bouncing until the whole land is drawn. Its pictures
 * would come in one by one, with holes between them.
 * `first`: somebody opens the app for the very first time. `start`: a normal start, much
 * shorter. `arrive`: the places appear after the questions of the first start.
 */
export type OpeningKind = 'wait' | 'first' | 'start' | 'arrive';
/** How long each one lasts. No picture keeps anybody waiting longer than that. */
const LENGTH: Record<OpeningKind, number> = { wait: 5000, first: 2000, start: 1000, arrive: 1200 };

const isCalm = () => document.documentElement.dataset.motion === 'reduced';

/** True while this screen is the first one after the app has started. */
export const useIsStart = () => useState(() => bootRing() !== null)[0];

/** Once drawn, the pictures stay for as long as the app is open. */
let isLandDrawn = false;

/** The opening that is running, or null. A touch or a key ends it at once, but not the waiting. */
export function useOpening(welcomed: boolean, isHidden: boolean) {
  const [kind, setKind] = useState<OpeningKind | null>(isLandDrawn ? null : 'wait');
  const end = useCallback(
    (which: OpeningKind) => setKind((now) => (now !== which ? now : which !== 'wait' || isCalm() ? null : welcomed ? 'start' : 'first')),
    [welcomed],
  );
  // In the same moment as the pictures: a touch that comes right then ends the opening as well.
  useLayoutEffect(() => {
    // Nothing is drawn for a page that nobody sees. It opens when somebody looks.
    if (!kind || isHidden) return;
    const events = new AbortController();
    let timer = 0;
    const count = () => (timer = window.setTimeout(() => end(kind), LENGTH[kind]));
    if (kind === 'wait') count();
    else {
      // Counted from the moment when everything really begins to move: on a new device the graphics chip is busy for a second before that.
      void Promise.allSettled(document.getAnimations().map((one) => one.ready)).then(() => events.signal.aborted || count());
      for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => end(kind), { signal: events.signal });
    }
    return () => {
      clearTimeout(timer);
      events.abort();
    };
  }, [kind, isHidden, end]);

  const onDrawn = useCallback(() => {
    isLandDrawn = true;
    end('wait');
  }, [end]);
  return { opening: kind, onDrawn, arrive: () => setKind(isCalm() ? null : 'arrive') };
}

/** Middle, height and roundness of the O in the picture of the logo. */
const LETTER = { x: 0.6754, y: 0.444, height: 0.458, squeeze: 0.83 };

/** The ring of index.html, on an even sky that hides the land. In the end it jumps into the logo and becomes its O. */
export function Ring({ logo, opening }: { logo: RefObject<HTMLElement | null>; opening: OpeningKind }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const [ring, target] = [ref.current, logo.current];
    if (!ring || !target || opening === 'wait') return;
    const { transform, borderTopColor: borderColor } = getComputedStyle(ring);
    // It leaves from where it is, in the colour it has. With nothing else that moves it, the flight stays smooth while scripts are busy.
    Object.assign(ring.style, { animation: 'none', borderColor });
    const sky = ring.parentElement!.getBoundingClientRect();
    // The logo is still small at this moment, but its size without that is known. Its O stays in place while it grows.
    const box = target.getBoundingClientRect();
    const x = box.left + box.width * LETTER.x - (sky.left + sky.width / 2);
    const y = box.top + box.height * LETTER.y - (sky.top + sky.height / 2);
    const scale = (target.offsetHeight * LETTER.height) / ring.offsetHeight;
    const there = `translate(${x}px, ${y}px) scale(${scale * LETTER.squeeze}, ${scale})`;
    const flight = ring.animate(
      [
        { transform, easing: 'ease-out' },
        { transform: 'translateY(10px) scale(1.18, 0.8)', offset: 0.22, easing: 'cubic-bezier(0.3, 0.9, 0.4, 1)' },
        { transform: there, opacity: 1, offset: 0.86 },
        { transform: there, opacity: 0 },
      ],
      { duration: opening === 'first' ? 780 : 460, fill: 'both' },
    );
    return () => flight.cancel();
  }, [opening, logo]);
  return <BootRing ref={ref} />;
}
