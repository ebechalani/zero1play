import { useEffect, useState, type RefObject } from 'react';

/** Coarse steps, so that a moving finger does not redraw the character all the time. */
const step = (value: number) => Math.round(Math.max(-1, Math.min(1, value)) * 4) / 4;

/** Where the companion looks: at the finger or the mouse. Undefined while nothing has moved. */
export function useGaze(root: RefObject<HTMLElement | null>, active: boolean): [number, number] | undefined {
  const [look, setLook] = useState<[number, number]>();
  useEffect(() => {
    const element = root.current;
    if (!active || !element) return setLook(undefined);
    let last = 0;
    const follow = ({ clientX, clientY, timeStamp }: PointerEvent) => {
      if (timeStamp - last < 120) return;
      last = timeStamp;
      const friend = element.querySelector('.zp-friend')?.getBoundingClientRect();
      if (!friend) return;
      const x = step((clientX - (friend.left + friend.width / 2)) / (innerWidth / 3));
      const y = step((clientY - (friend.top + friend.height / 3)) / (innerHeight / 3));
      setLook((before) => (before && before[0] === x && before[1] === y ? before : [x, y]));
    };
    element.addEventListener('pointermove', follow, { passive: true });
    element.addEventListener('pointerdown', follow, { passive: true });
    return () => {
      element.removeEventListener('pointermove', follow);
      element.removeEventListener('pointerdown', follow);
    };
  }, [root, active]);
  return look;
}
