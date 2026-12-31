// A sign can be pulled from the tray into a square, from one square to another, and off the board.
import { useRef, useState, type PointerEvent, type RefObject } from 'react';

/** Pixels after which a tap becomes a pull. */
const FAR = 10;

export interface Carried {
  sign: number;
  /** The square it comes from. Null: from the tray. */
  from: number | null;
  /** The square below it. */
  over: number | null;
}

interface CarryRules {
  isLocked: boolean;
  /** How far above a finger the sign floats, so that it can be seen. */
  lift: number;
  /** The sign that can be taken from here. Null: nothing. */
  signAt(cell: number): number | null;
  onLift(): void;
  onDrop(carried: Carried): void;
}

interface Hold extends Omit<Carried, 'over'> {
  id: number;
  x: number;
  y: number;
  lift: number;
}

export function useCarry(root: RefObject<HTMLElement | null>, ghost: RefObject<HTMLElement | null>, { isLocked, lift, signAt, onLift, onDrop }: CarryRules) {
  const hold = useRef<Hold | null>(null);
  const [carried, setCarried] = useState<Carried | null>(null);
  /** The same, known at once: a quick finger lets go before the screen is drawn again. */
  const now = useRef<Carried | null>(null);
  const carry = (next: Carried | null) => {
    now.current = next;
    setCarried(next);
  };

  const cellAt = (event: PointerEvent, above: number) => {
    const cell = document.elementFromPoint(event.clientX, event.clientY - above)?.closest<HTMLElement>('[data-cell]');
    return cell && root.current?.contains(cell) ? Number(cell.dataset.cell) : null;
  };
  const end = (event: PointerEvent, isDropped: boolean) => {
    if (hold.current?.id !== event.pointerId) return;
    const { lift: above } = hold.current;
    const { current: held } = now;
    hold.current = null;
    carry(null);
    if (held && isDropped && !isLocked) onDrop({ ...held, over: cellAt(event, above) });
  };

  const handlers = {
    onPointerDown(event: PointerEvent) {
      if (isLocked || event.button !== 0 || hold.current) return;
      const target = event.target as Element;
      const button = target.closest<HTMLElement>('.sd-button[data-sign]:not([data-tool])');
      const cell = target.closest<HTMLElement>('[data-cell]');
      const from = cell ? Number(cell.dataset.cell) : null;
      const sign = button ? Number(button.dataset.sign) : from === null ? null : signAt(from);
      if (sign === null) return;
      hold.current = { id: event.pointerId, sign, from, x: event.clientX, y: event.clientY, lift: event.pointerType === 'mouse' ? 0 : lift };
    },
    onPointerMove(event: PointerEvent) {
      const held = hold.current;
      if (held?.id !== event.pointerId) return;
      if (!now.current && Math.hypot(event.clientX - held.x, event.clientY - held.y) < FAR) return;
      if (!now.current) {
        // From now on no button hears anything, so letting go is no tap.
        root.current?.setPointerCapture(event.pointerId);
        onLift();
      }
      const { left, top } = root.current!.getBoundingClientRect();
      if (ghost.current) ghost.current.style.transform = `translate(${event.clientX - left}px, ${event.clientY - top - held.lift}px)`;
      const over = cellAt(event, held.lift);
      if (now.current?.over !== over || !now.current) carry({ sign: held.sign, from: held.from, over });
    },
    onPointerUp: (event: PointerEvent) => end(event, true),
    onPointerCancel: (event: PointerEvent) => end(event, false),
  };
  return { carried, handlers };
}
