import { memo, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type Ref } from 'react';
import { cx } from '@zero1/ui';
import { MIRROR, RIM, type Box } from './layout.ts';
import type { Cells } from './painting.ts';
import type { Kind } from './paints.ts';
import { Piece } from './Piece.tsx';
import { useStrokes, type StrokeRules } from './useStrokes.ts';

export interface BoardHandle {
  element: HTMLElement | null;
  /** The square at a place of the window. Null on the rim and on the mirror. */
  hit(clientX: number, clientY: number): number | null;
  square(index: number): HTMLElement | null;
}

interface BoardProps {
  /** The pattern hangs in a frame, our own sheet lies on the table. */
  look: 'model' | 'sheet';
  box: Box;
  cell: number;
  cols: number;
  cells: Cells;
  kinds: Kind[];
  signs: boolean;
  /** Where mirrors stand between two halves. */
  mirror?: { across: boolean; down: boolean };
  /** Squares that nobody paints. */
  given?: readonly boolean[];
  /** The half without them is glass. */
  glass?: 'left' | 'right' | 'top' | 'bottom';
  glowing?: readonly number[];
  /** Squares that call for the first touch. The first one shows what it would like to have. */
  calling?: { squares: number[]; kind: Kind | null } | null;
  /** Every new number sends a light over the board. */
  scan?: number;
  isDone: boolean;
  label: string;
  nameOf?(index: number): string;
  strokes: Omit<StrokeRules, 'hit' | 'cols'>;
  /** Enter, or the double tap of a screen reader. Without it the squares are only a picture. */
  onPress?(index: number): void;
  ref?: Ref<BoardHandle>;
}

const STEPS: Record<string, [x: number, y: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Squares on a board. Never mirrored: left is left in every language. */
export function Board({ look, box, cell, cols, cells, kinds, signs, mirror, given, glass, glowing = [], calling = null, scan = 0, isDone, label, nameOf, strokes, onPress, ref }: BoardProps) {
  const element = useRef<HTMLDivElement>(null);
  const rows = cells.length / cols;
  const canPaint = (index: number) => onPress !== undefined && !given?.[index];
  const [active, setActive] = useState(() => Math.max(0, cells.findIndex((_, i) => !given?.[i])));

  const offset = (n: number, half: number, isSplit = false) => (RIM + n + (isSplit && n >= half ? MIRROR : 0)) * cell;
  const xOf = (index: number) => offset(index % cols, cols / 2, mirror?.across);
  const yOf = (index: number) => offset(Math.floor(index / cols), rows / 2, mirror?.down);
  const squares = () => element.current?.querySelectorAll<HTMLElement>('[data-square]');

  const hit = (clientX: number, clientY: number): number | null => {
    const { left, top } = element.current!.getBoundingClientRect();
    const find = (place: number, count: number, isSplit = false) => {
      let n = place / cell - RIM;
      if (isSplit && n >= count / 2) {
        n -= MIRROR;
        if (n < count / 2) return -1;
      }
      return n >= 0 && n < count ? Math.floor(n) : -1;
    };
    const [x, y] = [find(clientX - left, cols, mirror?.across), find(clientY - top, rows, mirror?.down)];
    return x < 0 || y < 0 ? null : y * cols + x;
  };
  useImperativeHandle(ref, () => ({ get element() { return element.current; }, hit, square: (index) => squares()?.[index] ?? null }));
  const pointer = useStrokes({ ...strokes, cols, hit });

  const walk = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step || !onPress) return;
    event.preventDefault();
    let [x, y] = [active % cols, Math.floor(active / cols)];
    do {
      x += step[0];
      y += step[1];
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    } while (!canPaint(y * cols + x));
    setActive(y * cols + x);
    squares()?.[y * cols + x]?.focus();
  };

  return (
    <div
      ref={element}
      className={cx('gp-board', isDone && 'gp-done')}
      data-look={look}
      data-mosaic={kinds.some(({ shape }) => shape !== 'square') || undefined}
      dir="ltr"
      role="group"
      aria-label={label}
      style={{ '--c': `${cell}px`, left: box.x, top: box.y, width: box.width, height: box.height } as CSSProperties}
      onKeyDown={walk}
      {...pointer}
    >
      <span className="gp-bed" />
      {glass && <span className="gp-glass" data-side={glass} />}
      {cells.map((kind, index) => (
        <Square
          key={index}
          index={index}
          x={xOf(index)}
          y={yOf(index)}
          wave={(index % cols) + Math.floor(index / cols)}
          kind={kind === 0 ? undefined : kinds[kind - 1]}
          sign={signs}
          state={glowing.includes(index) ? 'hint' : calling?.squares.includes(index) ? 'calling' : undefined}
          wish={calling?.squares[0] === index ? calling.kind : null}
          name={nameOf?.(index)}
          isButton={canPaint(index)}
          isActive={active === index}
          onPress={onPress}
          onFocus={setActive}
        />
      ))}
      {mirror?.across && <span className="gp-mirror" />}
      {mirror?.down && <span className="gp-mirror" data-lies="" />}
      {scan > 0 && (
        <span key={scan} className="gp-scan">
          <i />
        </span>
      )}
    </div>
  );
}

interface SquareProps {
  index: number;
  x: number;
  y: number;
  wave: number;
  kind: Kind | undefined;
  sign: boolean;
  state: 'hint' | 'calling' | undefined;
  wish: Kind | null;
  name: string | undefined;
  isButton: boolean;
  isActive: boolean;
  onPress: ((index: number) => void) | undefined;
  onFocus(index: number): void;
}

/** Compares everything but the functions, which only ever use what is newest. */
const isSame = (a: SquareProps, b: SquareProps) =>
  a.x === b.x && a.y === b.y && a.kind === b.kind && a.sign === b.sign && a.state === b.state && a.wish === b.wish && a.name === b.name && a.isButton === b.isButton && a.isActive === b.isActive && a.onPress === b.onPress;

const Square = memo(function Square({ index, x, y, wave, kind, sign, state, wish, name, isButton, isActive, onPress, onFocus }: SquareProps) {
  const shown = kind ?? wish;
  const inside = shown && (
    <span className={kind ? 'gp-drop' : 'gp-wish'} key={kind ? `${kind.paint}${kind.shape}${kind.turn}` : 'wish'}>
      <Piece kind={shown} sign={sign} />
    </span>
  );
  const place = { left: x, top: y, '--wave': wave } as CSSProperties;
  if (!isButton) {
    return (
      <span className="gp-square" data-square={index} data-state={state} data-filled={kind && ''} style={place} aria-hidden="true">
        {inside}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="gp-square"
      data-square={index}
      data-state={state}
      data-filled={kind && ''}
      style={place}
      tabIndex={isActive ? 0 : -1}
      aria-label={name}
      // A pointer has painted already when it came down. Only keys and screen readers click without one.
      onClick={({ detail }) => detail === 0 && onPress?.(index)}
      onFocus={() => onFocus(index)}
    >
      {inside}
    </button>
  );
}, isSame);
