// What all seven games do in the same way when a menu opens, when something has to wait, and when somebody asks for help.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from 'react';

/** Whatever flies stops in the middle of its way while a menu is open, and flies on afterwards. Whoever waits for its end waits as well. */
export function useStandstill(ref: RefObject<HTMLElement | null>, isHeld: boolean): void {
  useLayoutEffect(() => {
    if (!isHeld) return;
    const moving = ref.current!.getAnimations({ subtree: true }).filter(({ playState }) => playState === 'running');
    for (const one of moving) one.pause();
    return () => moving.forEach((one) => one.playState === 'paused' && one.play());
  }, [ref, isHeld]);
}

/** The hand that shows how it goes is for eyes only. This says something with every hint. */
export function useSpokenHint(hint: number, say: () => void): void {
  const told = useRef(hint);
  const speak = useEffectEvent(say);
  useEffect(() => {
    if (hint > told.current) speak();
    told.current = hint;
  }, [hint]);
}
