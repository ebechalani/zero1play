import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { usePress, type StageApi } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { gridPlaces, usePlaces } from '../kit/match/places.ts';
import { aimedAt, type Point } from './aim.ts';
import { EMPTY, kindOf, sideOf, type Cells } from './board.ts';
import './chess.css';
import { PIECES, ROCK, STAR } from './drawings.ts';
import { placeName } from './notation.ts';
import { Promotion } from './Promotion.tsx';
import type { ChessMove } from './rules.ts';
import { S, TITLES } from './strings.ts';
import { useCarry } from './useCarry.ts';

/** What can lie on a board besides pieces. */
export const [STAR_CELL, ROCK_CELL] = ['*', '#'];
const drawingOf = (cell: string) => (cell === STAR_CELL ? STAR : cell === ROCK_CELL ? ROCK : PIECES[cell]!);

/** Milliseconds until a piece has arrived. */
export const SLIDE = 320;
/** In squares: the edge of the board, without and with letters. */
const RIM = 0.2;
const RIM_WITH_LETTERS = 0.46;
const LIP = 0.12;
export const boardAspect = (cols: number, rows: number, letters: boolean) => {
  const rim = letters ? RIM_WITH_LETTERS : RIM;
  return (cols + 2 * rim) / (rows + 2 * rim + LIP);
};
/** Whoever lets go this near to a square, in squares, means it. */
const NEAR = 0.85;

/** What the last move did, so that it can be seen. */
export interface Trace {
  /** From, to. A king that castles comes with its rook. */
  slides: readonly (readonly [number, number])[];
  gone?: { at: number; cell: string };
  /** Somebody goes back, so no square is marked. */
  isBack?: boolean;
}
export interface Arrow {
  from: number;
  to: number;
  kind: 'tip' | 'danger';
}

export interface BoardProps {
  cols: number;
  rows: number;
  /** Pixels, with the edge. */
  width: number;
  letters: boolean;
  /** Dark sits below. */
  isTurned?: boolean;
  cells: Cells;
  /** Everything that may be played now. Empty while nobody may. */
  moves: readonly ChessMove[];
  /** Goes up with every move. */
  count: number;
  trace: Trace | null;
  /** The only piece that can move is always in the hand. */
  always?: number;
  /** The king that is attacked, and whether it is caught. */
  check?: number;
  isMate?: boolean;
  /** Good places, for hints. */
  glow?: readonly number[];
  /** Places where a guard could take. */
  guarded?: readonly number[];
  arrows?: readonly Arrow[];
  /** The pieces beckon a few times before the first move: these are yours. */
  invites?: boolean;
  /** Plays a move. Returns false when nothing came of it. */
  onMove(move: ChessMove, square: HTMLElement): boolean;
  /** Somebody touched a square that leads nowhere. Returns true when it was answered. */
  onStray?(at: number): boolean;
  api: StageApi;
  children?: ReactNode;
}

const isCalm = () => document.documentElement.dataset.motion === 'reduced';
const shake = (element: Element | null | undefined) =>
  !isCalm() && element?.animate([0, -9, 9, -5, 5, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 380, easing: 'ease-out' });

/** A chessboard of any size: tap a piece and a square, pull it, or use the arrow keys. */
export function Board(props: BoardProps) {
  const { cols, rows, width, letters, isTurned = false, cells, moves, count, trace, always, check = -1, isMate, glow = [], guarded = [], arrows = [], invites, onMove, onStray, api, children } = props;
  const t = useT();
  const rim = letters ? RIM_WITH_LETTERS : RIM;
  const square = width / (cols + 2 * rim);
  /** Where a square is seen. The board is turned for dark, and never mirrored. */
  const seenAt = (at: number) => (isTurned ? { x: cols - 1 - (at % cols), y: rows - 1 - Math.floor(at / cols) } : { x: at % cols, y: Math.floor(at / cols) });
  const squares = gridPlaces(cols, rows).map((_, at) => seenAt(at));
  const places = usePlaces(squares, always ?? moves[Math.floor(moves.length / 2)]?.from ?? 0);

  const [choice, setChoice] = useState<{ at: number; count: number } | null>(null);
  /** A pawn waits on the last row until somebody has said what it becomes. */
  const [waiting, setWaiting] = useState<{ moves: ChessMove[]; count: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const pieces = useRef(new Map<number, HTMLElement>());

  const chosen = moves.length === 0 ? null : (always ?? (choice?.count === count && moves.some(({ from }) => from === choice.at) ? choice.at : null));
  const targets = new Set(moves.flatMap(({ from, to }) => (from === chosen ? [to] : [])));
  const canMove = new Set(moves.map(({ from }) => from));
  const pending = waiting?.count === count && moves.length > 0 ? waiting.moves : null;
  const squareAt = (at: number) => area.current!.querySelector<HTMLElement>(`[data-place="${at}"]`)!;

  /* The last move is seen: pieces slide from where they were, or from where they were let go. */
  const shown = useRef(count);
  const dropped = useRef<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const isNew = count > shown.current;
    shown.current = count;
    const start = dropped.current;
    dropped.current = null;
    if (!isNew || !trace || isCalm()) return;
    const speed = Number(getComputedStyle(root.current!).getPropertyValue('--z1-speed')) || 1;
    trace.slides.forEach(([from, to], i) => {
      const [one, two] = [seenAt(from), seenAt(to)];
      const [x, y] = start && i === 0 ? [start.x - 0.5 - two.x, start.y - 0.5 - two.y] : [one.x - two.x, one.y - two.y];
      const way = [`translate(${x * square}px, ${y * square}px)`, `translate(${(x * square) / 2}px, ${(y * square) / 2 - square * 0.12}px) scale(1.12)`, 'none'];
      pieces.current.get(to)?.animate(way.map((transform) => ({ transform })), { duration: (start && i === 0 ? SLIDE / 2 : SLIDE) / speed, easing: 'cubic-bezier(.3,.1,.3,1)' });
    });
    // Only a new move has something to show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const refuse = (at: number) => {
    if (onStray?.(at)) return;
    api.sfx('bump');
    shake(pieces.current.get(at));
    // A king in danger explains why other pieces have to wait.
    if (check >= 0 && check !== at) shake(pieces.current.get(check));
  };
  const choose = (at: number | null) => {
    setChoice(at === null ? null : { at, count });
    api.sfx(at === null ? 'drop' : 'pick');
  };
  const tryMove = (from: number, to: number, drop?: { x: number; y: number }): boolean => {
    const found = moves.filter((move) => move.from === from && move.to === to);
    if (found.length === 0) return false;
    if (found.length > 1) {
      setWaiting({ moves: found, count });
      return false;
    }
    dropped.current = drop ?? null;
    const isPlayed = onMove(found[0]!, squareAt(to));
    if (!isPlayed) dropped.current = null;
    return isPlayed;
  };
  /** The choice disappears, and whoever plays with keys goes on where the pawn is. */
  const leave = (at: number) => {
    setWaiting(null);
    squareAt(at).focus({ preventScroll: true });
  };
  /** Where the last finger came down, in squares. Null for a mouse and for keys, which are exact. */
  const finger = useRef<Point | null>(null);
  const press = usePress<HTMLButtonElement>((button) => {
    const touched = Number(button.dataset.place);
    if (moves.length === 0) return void onMove({ from: touched, to: touched }, button);
    const isDead = cells[touched] === EMPTY && !targets.has(touched);
    const meant = isDead && finger.current ? aimedAt(finger.current, chosen === null ? canMove : targets, squares, square) : null;
    const at = meant ?? touched;
    if (chosen !== null && targets.has(at)) return void tryMove(chosen, at);
    if (always !== undefined) return at === always ? void api.sfx('pick') : refuse(at);
    if (canMove.has(at)) return choose(at === chosen ? null : at);
    if (cells[at] !== EMPTY) return refuse(at);
    if (chosen !== null) {
      api.sfx('bump');
      return void shake(pieces.current.get(chosen));
    }
    if (onStray?.(at)) return;
    // Nothing is there. The pieces that can move say so.
    api.sfx('tap');
    if (!isCalm()) for (const from of canMove) pieces.current.get(from)?.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  });
  const carry = useCarry({
    square,
    pick(x, y) {
      const at = squares.findIndex((place) => place.x === Math.floor(x) && place.y === Math.floor(y));
      return canMove.has(at) ? at : null;
    },
    element: (at) => pieces.current.get(at) ?? null,
    onLift: (at) => chosen !== at && choose(at),
    onDrop({ from, x, y }) {
      let [best, distance] = [-1, NEAR];
      for (const { from: own, to } of moves) {
        if (own !== from) continue;
        const away = Math.hypot(squares[to]!.x + 0.5 - x, squares[to]!.y + 0.5 - y);
        if (away < distance) [best, distance] = [to, away];
      }
      if (best >= 0) return tryMove(from, best, { x, y });
      const at = squares.findIndex((place) => place.x === Math.floor(x) && place.y === Math.floor(y));
      if (at >= 0 && at !== from) refuse(at);
      return false;
    },
  });

  const what = (at: number) => {
    const cell = cells[at]!;
    if (cell === EMPTY) return t(S.empty);
    if (cell === STAR_CELL) return t(S.star);
    return cell === ROCK_CELL ? t(S.rock) : t(S.piece, { piece: t(TITLES[kindOf(cell)]), side: t(sideOf(cell) === 0 ? S.white : S.black) });
  };
  const marks = new Set(trace?.isBack ? [] : trace?.slides[0]);
  /** The first square on the left of light is a dark one. */
  const isDark = (at: number) => ((at % cols) + rows - 1 - Math.floor(at / cols)) % 2 === 0;
  const style = (at: number) => ({ '--x': squares[at]!.x, '--y': squares[at]!.y }) as CSSProperties;
  return (
    <div
      ref={root}
      className="ch-board"
      role="group"
      aria-label={t(S.board)}
      data-open={moves.length > 0 || undefined}
      style={{ '--c': `${square}px`, '--rim': rim, '--lip': LIP, '--cols': cols, '--rows': rows } as CSSProperties}
      onKeyDown={(event: KeyboardEvent) => event.key === 'Escape' && (pending ? leave(pending[0]!.from) : chosen !== null && always === undefined && choose(null))}
    >
      {letters && <Edge cols={cols} rows={rows} isTurned={isTurned} />}
      <div
        ref={area}
        className="ch-area"
        {...carry}
        onPointerDownCapture={({ pointerType, clientX, clientY, currentTarget }) => {
          const { left, top } = currentTarget.getBoundingClientRect();
          finger.current = pointerType === 'touch' ? { x: (clientX - left) / square, y: (clientY - top) / square } : null;
        }}
        onKeyDownCapture={() => (finger.current = null)}
      >
        <div className="ch-squares">
          {squares.map((_, at) => (
            <button
              key={at}
              type="button"
              className="ch-square"
              style={style(at)}
              data-dark={isDark(at) || undefined}
              data-last={marks.has(at) || undefined}
              data-chosen={at === chosen || undefined}
              data-target={targets.has(at) ? (cells[at] === EMPTY ? 'free' : cells[at] === STAR_CELL ? 'star' : 'take') : undefined}
              data-glow={glow.includes(at) || undefined}
              data-guarded={guarded.includes(at) || undefined}
              data-check={at === check || undefined}
              aria-label={t(targets.has(at) ? S.canGo : S.holds, { place: placeName(at, cols, rows), what: what(at) })}
              {...press}
              {...places.of(at)}
            />
          ))}
        </div>
        <Arrows arrows={arrows} seenAt={seenAt} cols={cols} rows={rows} />
        <div className="ch-pieces" aria-hidden="true">
          {trace?.gone && (
            <span key={`gone ${count}`} className="ch-piece ch-gone" style={style(trace.gone.at)}>
              <Drawing svg={drawingOf(trace.gone.cell)} />
            </span>
          )}
          {[...cells].map((cell, at) =>
            cell === EMPTY ? null : (
              <span
                key={at}
                ref={(element) => void (element ? pieces.current.set(at, element) : pieces.current.delete(at))}
                className="ch-piece"
                style={style(at)}
                data-cell={cell}
                data-chosen={at === chosen || undefined}
                data-invites={(invites && chosen === null && canMove.has(at)) || undefined}
                data-mate={(isMate && at === check) || undefined}
              >
                <Drawing svg={drawingOf(cell)} />
              </span>
            ),
          )}
        </div>
      </div>
      {pending && <Promotion moves={pending} cell={cells[pending[0]!.from]!} onChoose={(move) => (leave(move.to), void onMove(move, squareAt(move.to)))} onCancel={() => leave(pending[0]!.from)} />}
      {children}
    </div>
  );
}

/** Letters below and numbers on the left, as on every chessboard in the world. */
function Edge({ cols, rows, isTurned }: { cols: number; rows: number; isTurned: boolean }) {
  const [files, ranks] = [Array.from({ length: cols }, (_, i) => 'abcdefgh'[i]!), Array.from({ length: rows }, (_, i) => rows - i)];
  if (isTurned) [files, ranks].forEach((list) => list.reverse());
  return (
    <div className="ch-edge" aria-hidden="true">
      <span className="ch-files">{files.map((file) => <i key={file}>{file}</i>)}</span>
      <span className="ch-ranks">{ranks.map((rank) => <i key={rank}>{rank}</i>)}</span>
    </div>
  );
}

const ARROWS: Record<Arrow['kind'], readonly [string, string]> = { tip: ['#FBBF24', '#FFF3B0'], danger: ['#E0455A', '#FFB3A9'] };
function Arrows({ arrows, seenAt, cols, rows }: { arrows: readonly Arrow[]; seenAt(at: number): { x: number; y: number }; cols: number; rows: number }) {
  if (arrows.length === 0) return null;
  return (
    <svg className="ch-arrows" viewBox={`0 0 ${cols} ${rows}`} aria-hidden="true">
      {arrows.map(({ from, to, kind }) => {
        const [one, two] = [seenAt(from), seenAt(to)];
        const [dx, dy] = [two.x - one.x, two.y - one.y];
        const long = Math.hypot(dx, dy) || 1;
        const [ux, uy] = [dx / long, dy / long];
        const at = (ahead: number, aside = 0) => `${one.x + 0.5 + ux * ahead - uy * aside} ${one.y + 0.5 + uy * ahead + ux * aside}`;
        const end = long - 0.12;
        const d = `M${at(0.1, 0.11)}L${at(end - 0.42, 0.11)}L${at(end - 0.42, 0.3)}L${at(end)}L${at(end - 0.42, -0.3)}L${at(end - 0.42, -0.11)}L${at(0.1, -0.11)}Z`;
        const [base, light] = ARROWS[kind];
        return (
          <g key={`${from} ${to} ${kind}`} data-kind={kind}>
            <path d={d} fill={base} stroke={base} strokeWidth=".16" strokeLinejoin="round" />
            <path d={d} fill={light} stroke={light} strokeWidth=".03" strokeLinejoin="round" opacity=".8" />
          </g>
        );
      })}
    </svg>
  );
}
