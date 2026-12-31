// The tablet itself as the board. Many devices cannot do it, so its button only comes where it works.
import { useEffect, useRef, useState } from 'react';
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

export function useTilt(isWanted: boolean): Tilt {
  const [state, setState] = useState<Tilt['state']>('none');
  const [isAllowed, setAllowed] = useState(false);
  const now = useRef<Direction | null>(null);
  const zero = useRef<Direction | null>(null);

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
