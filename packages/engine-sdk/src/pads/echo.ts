// The key on the screen moves when the same key of the real keyboard is pressed. One keyboard speaks
// to whatever pad is on the screen, so that no game has to carry the news from one to the other.
import { useEffect, useEffectEvent } from 'react';
import { plainSign } from './match.ts';

/** `false` when the game did not want the sign. */
type Listener = (id: string, isWelcome: boolean) => void;
const listeners = new Set<Listener>();

export function echo(id: string, isWelcome: boolean) {
  for (const listener of listeners) listener(plainSign(id), isWelcome);
}

export function useEcho(listener: Listener) {
  const heard = useEffectEvent(listener);
  useEffect(() => {
    const listen: Listener = (id, isWelcome) => heard(id, isWelcome);
    listeners.add(listen);
    return () => void listeners.delete(listen);
  }, []);
}
