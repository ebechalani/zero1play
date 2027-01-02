import { useEffectEvent, useLayoutEffect, useRef, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { cx } from './cx.ts';
import { isRtl } from './dom.ts';

export type Side = 'top' | 'bottom' | 'start' | 'end';
export type Align = 'start' | 'center' | 'end';

export interface Placement {
  /** Side of the anchor it prefers. It moves to the other side when there is no room. */
  side: Side;
  align: Align;
  /** Distance to the anchor in pixels. */
  gap?: number;
}

interface Size {
  width: number;
  height: number;
}
interface Box extends Size {
  left: number;
  top: number;
}
type Edge = 'top' | 'bottom' | 'left' | 'right';

/** Room kept free at the edges of the screen. */
const MARGIN = 8;
const OPPOSITE: Record<Edge, Edge> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const clamp = (value: number, max: number) => Math.max(MARGIN, Math.min(value, max));

/** Puts a box next to its anchor and keeps it on the screen. */
export function placeNear(anchor: Box, box: Size, screen: Size, placement: Placement, rtl: boolean) {
  const { side, align, gap = 8 } = placement;
  const wished: Edge = side === 'start' ? (rtl ? 'right' : 'left') : side === 'end' ? (rtl ? 'left' : 'right') : side;
  const upright = wished === 'top' || wished === 'bottom';
  const room: Record<Edge, number> = {
    top: anchor.top - gap - MARGIN,
    bottom: screen.height - anchor.top - anchor.height - gap - MARGIN,
    left: anchor.left - gap - MARGIN,
    right: screen.width - anchor.left - anchor.width - gap - MARGIN,
  };
  const fits = room[wished] >= (upright ? box.height : box.width);
  const edge = fits || room[wished] >= room[OPPOSITE[wished]] ? wished : OPPOSITE[wished];
  const height = upright ? Math.min(box.height, room[edge]) : box.height;

  /** Start and end follow the reading direction, but only sideways. */
  const along = (from: number, length: number, own: number, flip: boolean) => {
    if (align === 'center') return from + (length - own) / 2;
    return (align === 'start') !== flip ? from : from + length - own;
  };
  let x = along(anchor.left, anchor.width, box.width, rtl);
  let y = along(anchor.top, anchor.height, height, false);
  if (edge === 'top') y = anchor.top - gap - height;
  if (edge === 'bottom') y = anchor.top + anchor.height + gap;
  if (edge === 'left') x = anchor.left - gap - box.width;
  if (edge === 'right') x = anchor.left + anchor.width + gap;

  return {
    x: Math.round(clamp(x, screen.width - box.width - MARGIN)),
    y: Math.round(clamp(y, screen.height - height - MARGIN)),
    edge,
    maxHeight: Math.floor(upright ? room[edge] : screen.height - 2 * MARGIN),
  };
}

/** Open boxes, newest last. A click inside a newer one does not count as outside an older one. */
const open: HTMLElement[] = [];

export interface FloatingProps extends ComponentProps<'div'>, Placement {
  anchor: HTMLElement;
  /** Called for a press outside the box and its anchor. */
  onOutside?(): void;
  /** Picks the element inside the box that receives the focus when it opens. */
  takeFocus?(box: HTMLElement): HTMLElement | null;
}

/**
 * A box in front of everything else, next to its anchor. It sits in the browser's
 * top layer, so no scrolling panel can cut it off, and inside the dialog that
 * contains its anchor, because everything outside an open dialog is inert.
 */
export function Floating({ anchor, side, align, gap, onOutside, takeFocus, className, ...rest }: FloatingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const place = useEffectEvent(() => {
    const box = ref.current;
    if (!box) return;
    const { scrollTop } = box;
    // Measure without the limits of the previous position.
    Object.assign(box.style, { left: '0', top: '0', maxHeight: '' });
    const screen = { width: document.documentElement.clientWidth, height: window.innerHeight };
    const size = { width: box.offsetWidth, height: box.offsetHeight };
    const spot = placeNear(anchor.getBoundingClientRect(), size, screen, { side, align, gap }, isRtl(anchor));
    Object.assign(box.style, { left: `${spot.x}px`, top: `${spot.y}px`, maxHeight: `${spot.maxHeight}px` });
    box.dataset.edge = spot.edge;
    // Without its limits for a moment, it has forgotten how far it was scrolled.
    box.scrollTop = scrollTop;
  });
  const press = useEffectEvent((event: PointerEvent) => {
    const target = event.target as Node;
    const newer = open.slice(open.indexOf(ref.current!));
    if (!anchor.contains(target) && !newer.some((box) => box.contains(target))) onOutside?.();
  });

  useLayoutEffect(() => {
    const box = ref.current!;
    // Safari 16 has no popovers. There the fixed position in the style sheet does the job.
    box.showPopover?.();
    open.push(box);
    const events = new AbortController();
    const { signal } = events;
    window.addEventListener('resize', () => place(), { signal });
    // What is scrolled inside the box does not move its anchor.
    const follow = ({ target }: Event) => void (box.contains(target as Node) || place());
    window.addEventListener('scroll', follow, { signal, capture: true, passive: true });
    document.addEventListener('pointerdown', (event) => press(event), { signal, capture: true });
    return () => {
      events.abort();
      open.splice(open.indexOf(box), 1);
    };
  }, []);

  // After every change, because the content decides the size.
  useLayoutEffect(() => place());

  const focus = useEffectEvent(() => takeFocus?.(ref.current!)?.focus({ preventScroll: true }));
  useLayoutEffect(() => focus(), []);

  return createPortal(
    <div
      ref={ref}
      popover="manual"
      tabIndex={takeFocus ? -1 : undefined}
      dir={isRtl(anchor) ? 'rtl' : 'ltr'}
      lang={anchor.closest('[lang]')?.getAttribute('lang') ?? undefined}
      className={cx('z1-float', className)}
      {...rest}
    />,
    anchor.closest('dialog') ?? document.body,
  );
}
