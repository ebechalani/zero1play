import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { same, type Cell } from './world.ts';

interface TouchTilesProps {
  cols: number;
  rows: number;
  /** Where the robot stands, or where the way has come to. Keys begin there. */
  here: Cell;
  /** `each`: every tile counts as soon as the finger comes to it. `last`: only the one where it leaves, so a finger can follow the way first. */
  counts: 'each' | 'last';
  /** The arrow keys lead the robot, instead of only looking for a tile. */
  leads: boolean;
  nameOf(cell: Cell): string;
  /** Returns false when the finger should not lead any further. */
  onTouch(cell: Cell): boolean;
  /** What is drawn on the tiles. */
  children?: ReactNode;
}

const STEP: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** While a finger leads the way, it has to come this far into a tile, in tiles. Whoever cuts a corner does not mean the tile there. */
const INSIDE = 0.2;

/** All tiles of the board, to touch, to lead a finger over them, and for keys. */
export function TouchTiles({ cols, rows, here, counts, leads, nameOf, onTouch, children }: TouchTilesProps) {
  const area = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; last: Cell } | null>(null);
  /** Under the finger, as long as nothing counts yet. */
  const [under, setUnder] = useState<Cell | null>(null);
  const [cursor, setCursor] = useState(here);
  const inside = (value: number, count: number) => Math.min(count - 1, Math.max(0, value));
  const buttonOf = ({ x, y }: Cell) => area.current!.querySelectorAll('button')[y * cols + x];

  // The focus goes along with the robot.
  const [seen, setSeen] = useState(here);
  if (!same(seen, here)) {
    setSeen(here);
    if (leads) setCursor(here);
  }
  useEffect(() => {
    if (leads && area.current!.contains(document.activeElement)) buttonOf(here)?.focus({ preventScroll: true });
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [here.x, here.y, leads]);

  /** The tile below the pointer, and whether the pointer is well inside of it. */
  const find = ({ clientX, clientY }: PointerEvent) => {
    const box = area.current!.getBoundingClientRect();
    const [x, y] = [((clientX - box.left) / box.width) * cols, ((clientY - box.top) / box.height) * rows];
    const cell = { x: inside(Math.floor(x), cols), y: inside(Math.floor(y), rows) };
    return { cell, isInside: [x - cell.x, y - cell.y].every((part) => part > INSIDE && part < 1 - INSIDE) };
  };
  const down = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const { cell } = find(event);
    if (counts === 'last') {
      finger.current = { id: event.pointerId, last: cell };
      setUnder(cell);
    } else if (onTouch(cell) && !finger.current) finger.current = { id: event.pointerId, last: cell };
    area.current!.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    const now = finger.current;
    if (now?.id !== event.pointerId) return;
    const { cell, isInside } = find(event);
    if (same(cell, now.last)) return;
    if (counts === 'last') {
      now.last = cell;
      setUnder(cell);
      return;
    }
    const [x, y] = [cell.x - now.last.x, cell.y - now.last.y];
    // A finger that lies between two tiles, or beside the way, leads nowhere.
    if (!isInside || (x !== 0 && y !== 0)) return;
    const length = Math.abs(x + y);
    for (let i = 1; i <= length; i++) {
      if (!onTouch({ x: now.last.x + Math.sign(x) * i, y: now.last.y + Math.sign(y) * i })) {
        finger.current = null;
        return;
      }
    }
    now.last = cell;
  };
  const up = (event: PointerEvent) => {
    if (finger.current?.id !== event.pointerId) return;
    const { last } = finger.current;
    finger.current = null;
    setUnder(null);
    if (counts === 'last' && event.type === 'pointerup') onTouch(last);
  };
  const key = (event: KeyboardEvent) => {
    const step = STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const from = leads ? here : cursor;
    const next = { x: from.x + step[0], y: from.y + step[1] };
    if (next.x < 0 || next.y < 0 || next.x >= cols || next.y >= rows) return;
    if (!leads) buttonOf(next)?.focus();
    else if (!event.repeat) onTouch(next);
  };

  return (
    <div
      ref={area}
      className="rg-touch"
      style={{ '--cols': cols, '--rows': rows } as CSSProperties}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    >
      {children}
      {under && <i className="rg-under" style={{ '--x': under.x, '--y': under.y } as CSSProperties} />}
      {Array.from({ length: cols * rows }, (_, i): Cell => ({ x: i % cols, y: Math.floor(i / cols) })).map((cell) => (
        <button
          key={`${cell.x},${cell.y}`}
          type="button"
          tabIndex={same(cell, cursor) ? 0 : -1}
          aria-label={nameOf(cell)}
          style={{ '--x': cell.x, '--y': cell.y } as CSSProperties}
          onFocus={() => setCursor(cell)}
          // Fingers are followed above. This is for keys and screen readers.
          onClick={(event) => event.detail === 0 && onTouch(cell)}
        />
      ))}
    </div>
  );
}
