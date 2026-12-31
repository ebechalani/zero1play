// Pieces that move are seen on their way: out of the rack, along a line, through the air, and into the rack of whoever took them.
import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { MillMove } from './rules.ts';

/** Milliseconds. */
const TIMES = { put: 380, slide: 360, fly: 560, take: 620 };
export const timeOf = (move: MillMove, isFlight = false) => TIMES['take' in move ? 'take' : move.from === undefined ? 'put' : isFlight ? 'fly' : 'slide'];

export const isCalm = () => document.documentElement.dataset.motion === 'reduced';

export interface Travel {
  /** Goes up with every move. */
  count: number;
  move: MillMove | null;
  /** Where a piece lies now, and where it came from. */
  target: string;
  source: string;
  isFlight: boolean;
  speed: number;
}

/** Both ends are named by selectors, because a rack can be on a plate outside the board. Returns where a finger let go of a piece: from there it goes on. */
export function useTravel(board: RefObject<HTMLElement | null>, { count, move, target, source, isFlight, speed }: Travel) {
  const dropped = useRef<DOMRect | null>(null);
  const shown = useRef(count);
  useLayoutEffect(() => {
    const isNew = count > shown.current;
    shown.current = count;
    const start = dropped.current;
    dropped.current = null;
    if (!isNew || !move || isCalm()) return;
    const table = board.current?.closest('.ml-stage');
    const piece = table?.querySelector<HTMLElement>(target);
    const from = start ?? table?.querySelector(source)?.getBoundingClientRect();
    if (!piece || !from) return;
    const to = piece.getBoundingClientRect();
    const [x, y] = [from.x + from.width / 2 - to.x - to.width / 2, from.y + from.height / 2 - to.y - to.height / 2];
    const scale = from.width / to.width;
    // A slide stays on the wood. Everything else goes through the air.
    const isSlide = 'to' in move && move.from !== undefined && !isFlight;
    const middle = isSlide ? { transform: `translate(${x / 2}px, ${y / 2}px) scale(1.04)` } : { transform: `translate(${x / 2}px, ${y / 2 - to.height * 0.5}px) scale(${((1 + scale) / 2) * 1.25})` };
    piece.animate([{ transform: `translate(${x}px, ${y}px) scale(${scale})`, zIndex: 9 }, { ...middle, zIndex: 9 }, { transform: 'none', zIndex: 9 }], {
      duration: (start ? timeOf(move) / 2 : timeOf(move, isFlight)) / speed,
      easing: 'cubic-bezier(.35,.1,.3,1)',
    });
    // Only a new move has something to show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return dropped;
}
