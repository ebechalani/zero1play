import { useMemo, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { usePress, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import type { SudokuRound } from './logic.ts';
import { placeOf, type Room } from './room.ts';
import { Eyes, Sign, useNames } from './Sign.tsx';
import { S } from './strings.ts';
import { BLOCKS, type Cage, type Puzzle, type Unit } from './think.ts';

/** A sign that did not fit, for the moment in which everybody can see why. */
export interface Refusal {
  cell: number;
  sign: number;
  twins: number[];
  cage: Cage | null;
}

interface BoardProps {
  puzzle: Puzzle;
  looks: Pick<SudokuRound, 'signs' | 'items'>;
  resource: StageEnv['resource'];
  room: Room;
  cells: number[];
  /** Small numbers that somebody thinks about, one bit for each. */
  notes: number[];
  chosen: number | null;
  /** The square that the Tab key reaches. */
  active: number;
  /** All squares with this sign light up. */
  lit: number | null;
  /** Rows, columns and blocks to look at. */
  glowing: Unit[];
  glowingCage: Cage | null;
  refusal: Refusal | null;
  /** The finger with a sign is above this square. */
  over: number | null;
  /** Squares that become whole and hop. */
  cheering: ReadonlySet<number>;
  /** At the end, one sign after the other takes a bow. */
  bowing: number;
  /** Gaps call for the sign in the hand. */
  isCalling: boolean;
  isInviting: boolean;
  isDone: boolean;
  onPress(cell: number): void;
  onWalk(cell: number): void;
  onFocus(cell: number): void;
}

const STEPS: Record<string, [x: number, y: number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
export const OPERATION_SIGNS = { plus: '+', minus: '−', times: '×' } as const;
const TINTS = [['#ffe6ab', '#eebf62'], ['#c3e4ff', '#86bdf0'], ['#ffd2e3', '#f09dc0'], ['#cdf0b8', '#93cf7c'], ['#dfd0ff', '#b196ee']];

/** A colour for each group, never the same one side by side. */
function tintsOf(size: number, cages: Cage[]): number[] {
  const tints: number[] = [];
  const touches = (a: Cage, b: Cage) => a.cells.some((one) => b.cells.some((other) => Math.abs(one - other) === size || (Math.abs(one - other) === 1 && Math.floor(one / size) === Math.floor(other / size))));
  cages.forEach((cage, i) => {
    const taken = new Set(cages.slice(0, i).flatMap((other, j) => (touches(cage, other) ? [tints[j]] : [])));
    const free = TINTS.map((_, tint) => tint).filter((tint) => !taken.has(tint));
    tints.push(free[i % free.length] ?? 0);
  });
  return tints;
}

/** From one square toward another, -1 to 1 each way. */
function direction(size: number, from: number, to: number): [number, number] {
  const [x, y] = [(to % size) - (from % size), Math.floor(to / size) - Math.floor(from / size)];
  const far = Math.hypot(x, y) || 1;
  return [x / far, y / far];
}

/** The board. Never mirrored: left is left in every language. */
export function Board(props: BoardProps) {
  const { puzzle, looks, resource, room, cells, notes, chosen, active, lit, glowing, glowingCage, refusal, over, cheering, bowing, isCalling, isInviting, isDone, onPress, onWalk, onFocus } = props;
  const { size, given, cages } = puzzle;
  const { t, n, listOf } = useLocale();
  const element = useRef<HTMLDivElement>(null);
  const nameOf = useNames(looks, resource);
  const blocks = cages.length === 0 ? BLOCKS[size] : undefined;
  const tints = useMemo(() => tintsOf(size, cages), [size, cages]);
  const x = (cell: number) => placeOf(cell % size, blocks?.[0]);
  const y = (cell: number) => placeOf(Math.floor(cell / size), blocks?.[1]);
  const at = (from: number, to: number) => ({ '--x': x(from), '--y': y(from), '--w': x(to) - x(from) + 1, '--h': y(to) - y(from) + 1 }) as CSSProperties;

  const walk = (event: KeyboardEvent) => {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const [col, row] = [(active % size) + step[0], Math.floor(active / size) + step[1]];
    if (col < 0 || row < 0 || col >= size || row >= size) return;
    const next = row * size + col;
    onWalk(next);
    element.current?.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus();
  };

  const describe = (cell: number) => {
    const sign = cells[cell];
    const noted = Array.from({ length: size }, (_, i) => i + 1).filter((one) => notes[cell] & (1 << (one - 1)));
    const cage = cages.find((one) => one.cells.includes(cell));
    const thing = listOf([
      sign ? nameOf(sign) : noted.length > 0 ? t(S.perhaps, { signs: noted.map(n).join(' ') }) : t(S.empty),
      ...(cage ? [t(S[cage.operation], { n: n(cage.total) })] : []),
    ]);
    return t(S.place, { row: n(Math.floor(cell / size) + 1), column: n((cell % size) + 1), thing });
  };

  return (
    <div
      ref={element}
      className="sd-board"
      dir="ltr"
      role="group"
      aria-label={t(S.board, { n: n(size) })}
      data-done={isDone || undefined}
      data-signs={looks.signs}
      style={{ '--c': `${room.cell}px`, left: room.board.x, top: room.board.y, width: room.board.width, height: room.board.height } as CSSProperties}
      onKeyDown={walk}
    >
      {blocks ? (
        Array.from({ length: size }, (_, block) => {
          const [w, h] = blocks;
          const [col, row] = [block % (size / w), Math.floor(block / (size / w))];
          const first = row * h * size + col * w;
          return <span key={block} className="sd-block" data-tone={(col + row) % 2} style={at(first, first + (h - 1) * size + w - 1)} />;
        })
      ) : (
        <Ground size={size} given={given} cages={cages} tints={tints} glowing={glowingCage} />
      )}
      {['rim', 'light'].flatMap((part) => glowing.map(({ kind, cells: unit }) => <span key={`${part}${kind}${unit[0]}`} className="sd-band" data-part={part} style={at(unit[0], unit.at(-1)!)} />))}
      {cells.map((sign, cell) => {
        const tried = refusal?.cell === cell ? refusal.sign : 0;
        const isTwin = refusal?.twins.includes(cell) ?? false;
        const shown = tried || sign;
        return (
          <Square
            key={cell}
            cell={cell}
            style={{ ...at(cell, cell), '--wave': (cell % size) + Math.floor(cell / size) } as CSSProperties}
            label={describe(cell)}
            isActive={cell === active}
            onPress={onPress}
            onFocus={onFocus}
            facts={{
              'data-kind': given[cell] ? 'given' : sign ? 'own' : 'gap',
              'data-chosen': chosen === cell || undefined,
              'data-lit': (lit !== null && shown === lit) || undefined,
              'data-over': over === cell || undefined,
              'data-calling': (isCalling && !sign) || (isInviting && chosen === cell) || undefined,
              'data-shaking': isTwin || (refusal?.cage?.cells.includes(cell) && cell !== refusal.cell) || undefined,
              'data-cheering': cheering.has(cell) || undefined,
              'data-bowing': (isDone && sign === bowing) || undefined,
            }}
          >
            {shown ? (
              <span className="sd-tile" key={`${shown}${tried ? '!' : ''}`} data-tried={tried ? '' : undefined}>
                <Sign sign={shown} looks={looks} resource={resource} />
                {tried > 0 && refusal && refusal.twins.length > 0 && <Eyes toward={direction(size, cell, refusal.twins[0])} />}
                {isTwin && refusal && <Eyes toward={direction(size, cell, refusal.cell)} />}
              </span>
            ) : (
              notes[cell] > 0 && (
                <span className="sd-notes">
                  {Array.from({ length: size }, (_, i) => <i key={i}>{notes[cell] & (1 << i) ? n(i + 1) : ''}</i>)}
                </span>
              )
            )}
          </Square>
        );
      })}
      {cages.map((cage, i) => (
        <span
          key={cage.cells[0]}
          className="sd-label"
          aria-hidden="true"
          data-glowing={cage === glowingCage || undefined}
          data-shaking={(refusal !== null && cage === refusal.cage) || undefined}
          style={{ ...at(cage.cells[0], cage.cells[0]), '--deep': TINTS[tints[i]][1] } as CSSProperties}
        >
          {n(cage.total)}
          {OPERATION_SIGNS[cage.operation]}
        </span>
      ))}
    </div>
  );
}

interface SquareProps {
  cell: number;
  style: CSSProperties;
  label: string;
  isActive: boolean;
  facts: Record<`data-${string}`, string | boolean | undefined>;
  onPress(cell: number): void;
  onFocus(cell: number): void;
  children: ReactNode;
}

function Square({ cell, style, label, isActive, facts, onPress, onFocus, children }: SquareProps) {
  return (
    <button type="button" className="sd-square" data-cell={cell} style={style} tabIndex={isActive ? 0 : -1} aria-label={label} onFocus={() => onFocus(cell)} {...facts} {...usePress(() => onPress(cell))}>
      {children}
    </button>
  );
}

/** Coloured cushions, one for each group. Squares that are given lie alone on white. */
function Ground({ size, given, cages, tints, glowing }: { size: number; given: number[]; cages: Cage[]; tints: number[]; glowing: Cage | null }) {
  const INSET = 4;
  /** One rounded box over two neighbours: put together they make any group. */
  const boxes = (cells: number[]) =>
    cells.flatMap((from) =>
      [from, from + 1, from + size]
        .filter((to) => cells.includes(to) && (to !== from + 1 || to % size !== 0))
        .map((to) => (
          <rect
            key={`${from}-${to}`}
            x={(from % size) * 100 + INSET}
            y={Math.floor(from / size) * 100 + INSET}
            width={((to % size) - (from % size) + 1) * 100 - 2 * INSET}
            height={(Math.floor(to / size) - Math.floor(from / size) + 1) * 100 - 2 * INSET}
            rx="24"
          />
        )),
    );
  const groups = [...cages.map(({ cells }, i) => ({ cells, paint: TINTS[tints[i]] })), ...given.flatMap((sign, cell) => (sign ? [{ cells: [cell], paint: ['#ffffff', '#cdd8f3'] }] : []))];
  return (
    <svg className="sd-ground" viewBox={`0 0 ${size * 100} ${size * 100}`} aria-hidden="true">
      {glowing && <g stroke="#ffc933" strokeWidth="16" fill="#ffc933">{boxes(glowing.cells)}</g>}
      {groups.map(({ cells, paint: [light, deep] }) => (
        <g key={cells[0]}>
          <g fill={deep} transform="translate(0 5)">{boxes(cells)}</g>
          <g fill={light}>{boxes(cells)}</g>
        </g>
      ))}
    </svg>
  );
}
