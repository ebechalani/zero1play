import { useEffect, type RefObject } from 'react';
import { perform } from './reactions.ts';
import type { Piece } from './useRoom.ts';

const EVERY = 4500;

/** Now and then a pet or a robot does something by itself. */
export function useLife(scene: RefObject<HTMLElement | null>, pieces: Piece[], isLiving: boolean) {
  useEffect(() => {
    const alive = pieces.filter(({ thing }) => thing.alive);
    if (!isLiving || alive.length === 0) return;
    const timer = setInterval(() => {
      const { item, thing } = alive[Math.floor(Math.random() * alive.length)];
      perform(scene.current?.querySelector(`[data-thing="${item.id}"]`), thing.act);
    }, EVERY);
    return () => clearInterval(timer);
  }, [scene, pieces, isLiving]);
}
