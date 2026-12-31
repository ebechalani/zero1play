// The tablet itself as the board. Many devices cannot do it, so its button only comes where it works.
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Point } from './board.ts';
import { downIn, leanOf, type Direction } from './tilt.ts';

/** Some systems ask the person first, and only after a touch. */
type Asking = { requestPermission?: () => Promise<'granted' | 'denied'> };

const canAsk = () => typeof DeviceOrientationEvent !== 'undefined' && typeof (DeviceOrientationEvent as unknown as Asking).requestPermission === 'function';

export interface Tilt {
  /** `none`: there is nothing to switch on. */
  state: 'none' | 'off' | 'on';
  /** Has to be called from a touch. */
  toggle(): void;
  read(): Point | null;
}

/** What one round leaves to the next one, so that nobody has to switch it on again on every board. */
let kept: { state: Tilt['state']; isAllowed: boolean; zero: RefObject<Direction | null> } = { state: 'none', isAllowed: false, zero: { current: null } };

/** `isFirst`: a game begins, and begins with the joystick. */
export function useTilt(isWanted: boolean, isFirst: boolean): Tilt {
  const [state, setState] = useState<Tilt['state']>(isFirst || !isWanted ? 'none' : kept.state);
  const [isAllowed, setAllowed] = useState(kept.isAllowed);
  const now = useRef<Direction | null>(null);
  const zero = useRef(isFirst ? null : kept.zero.current);

  useEffect(() => {
    if (!isWanted || typeof DeviceOrientationEvent === 'undefined' || !matchMedia('(pointer: coarse)').matches) return;
    if (canAsk()) setState((before) => (before === 'none' ? 'off' : before));
    const listen = ({ beta, gamma }: DeviceOrientationEvent) => {
      // A device without the sense reports once, and nothing.
      if (beta === null || gamma === null) return;
      now.current = downIn(beta, gamma);
      setState((before) => (before === 'none' ? 'off' : before));
    };
    // A tablet that is turned to its side is held in a new way.
    const forget = () => void (zero.current = null);
    window.addEventListener('deviceorientation', listen);
    screen.orientation?.addEventListener('change', forget);
    return () => {
      window.removeEventListener('deviceorientation', listen);
      screen.orientation?.removeEventListener('change', forget);
    };
  }, [isWanted, isAllowed]);

  // The next round begins before this one is taken away, so nothing may wait for its end.
  useEffect(() => void (kept = { state, isAllowed, zero }), [state, isAllowed]);

  const start = async () => {
    if (canAsk() && !isAllowed) {
      const answer = await (DeviceOrientationEvent as unknown as Asking).requestPermission!().catch(() => 'denied');
      // Nobody is asked twice. The joystick is still there.
      if (answer !== 'granted') return setState('none');
      setAllowed(true);
    }
    zero.current = null;
    setState('on');
  };

  return {
    state,
    toggle: () => (state === 'on' ? setState('off') : void start()),
    read() {
      if (state !== 'on' || !now.current) return null;
      zero.current ??= now.current;
      return leanOf(zero.current, now.current, screen.orientation?.angle ?? 0);
    },
  };
}
