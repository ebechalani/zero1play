import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { defineStrings, useLocale } from '@zero1/i18n';
import { cx } from '@zero1/ui';
import './sortable.css';

const S = defineStrings('studio.sortable', {
  handle: { en: 'Move "{name}". Drag it, or use the arrow keys.', fr: 'Déplacer « {name} ». Faites glisser ou utilisez les flèches.', ar: 'نقل "{name}" بالسحب أو بمفاتيح الأسهم' },
  moved: { en: '"{name}" is now number {n} of {count}', fr: '« {name} » est maintenant numéro {n} sur {count}', ar: '"{name}" الآن رقم {n} من {count}' },
});

export interface SortableListProps<T> {
  items: readonly T[];
  keyOf(item: T, index: number): string;
  /** What an item is called, for people who listen. */
  nameOf(item: T, index: number): string;
  onMove(from: number, to: number): void;
  /** Draws an item. Put `handle` where it can be dragged. */
  children(item: T, index: number, handle: ReactNode): ReactNode;
  className?: string;
}

interface Drag {
  from: number;
  to: number;
  offset: number;
  /** Height of the dragged item with the gap after it: what the others make room for. */
  room: number;
}

/** Moves an entry of a list to another place. */
export function moved<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Scrolls when something is dragged to the edge of the nearest scrolling box. */
function scrollNear(element: Element, y: number) {
  let box = element.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) return;
  const { top, bottom } = box.getBoundingClientRect();
  const edge = 56;
  if (y < top + edge) box.scrollTop -= 12;
  else if (y > bottom - edge) box.scrollTop += 12;
}

/** A vertical list whose entries can be put in another order, with a finger, a mouse or the arrow keys. */
export function SortableList<T>({ items, keyOf, nameOf, onMove, children, className }: SortableListProps<T>) {
  const { t, n } = useLocale();
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState('');
  const start = useRef({ y: 0, scroll: 0, boxes: [] as { top: number; height: number }[] });
  /** The handle that keeps the focus after a move with the keyboard. */
  const focus = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (focus.current === null) return;
    list.current?.children[focus.current]?.querySelector<HTMLElement>('.sortable-handle')?.focus();
    focus.current = null;
  }, [items]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || to === from) return;
    setMessage(t(S.moved, { name: nameOf(items[from], from), n: n(to + 1), count: n(items.length) }));
    onMove(from, to);
  };
  const boxes = () => [...list.current!.children].map((child) => child.getBoundingClientRect());

  const grab = (event: PointerEvent<HTMLElement>, from: number) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const all = boxes();
    start.current = { y: event.clientY, scroll: all[0].top, boxes: all.map(({ top, height }) => ({ top, height })) };
    const gap = all.length > 1 ? all[1].top - all[0].top - all[0].height : 0;
    setDrag({ from, to: from, offset: 0, room: all[from].height + gap });
  };
  const pull = (event: PointerEvent<HTMLElement>) => {
    if (!drag) return;
    scrollNear(event.currentTarget, event.clientY);
    // The first entry tells how far the list has been scrolled meanwhile. It may itself be moved out of the way.
    const first = list.current!.getBoundingClientRect().top;
    const scrolled = first - (start.current.scroll - (Number.parseFloat(getComputedStyle(list.current!).paddingTop) || 0));
    const offset = event.clientY - start.current.y - scrolled;
    const { top, height } = start.current.boxes[drag.from];
    const middle = top + height / 2 + offset;
    let to = 0;
    for (const [index, box] of start.current.boxes.entries()) {
      if (index !== drag.from && middle > box.top + box.height / 2) to++;
    }
    setDrag({ ...drag, offset, to });
  };
  const drop = () => {
    if (!drag) return;
    setDrag(null);
    move(drag.from, drag.to);
  };
  const press = (event: KeyboardEvent, index: number) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const to = index + step;
    if (to < 0 || to >= items.length) return;
    focus.current = to;
    move(index, to);
  };
  const shift = (index: number): number => {
    if (!drag) return 0;
    if (index === drag.from) return drag.offset;
    if (index > drag.from && index <= drag.to) return -drag.room;
    if (index < drag.from && index >= drag.to) return drag.room;
    return 0;
  };

  return (
    <>
      <ul ref={list} className={cx('sortable', className)} data-dragging={drag !== null || undefined}>
        {items.map((item, index) => (
          <li key={keyOf(item, index)} data-dragged={drag?.from === index || undefined} style={drag ? ({ transform: `translateY(${shift(index)}px)` } as CSSProperties) : undefined}>
            {children(
              item,
              index,
              <button
                type="button"
                className="sortable-handle"
                aria-label={t(S.handle, { name: nameOf(item, index) })}
                onPointerDown={(event) => grab(event, index)}
                onPointerMove={pull}
                onPointerUp={drop}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(event) => press(event, index)}
              >
                <Icon name="drag" />
              </button>,
            )}
          </li>
        ))}
      </ul>
      <span className="sr-only" role="status">
        {message}
      </span>
    </>
  );
}
