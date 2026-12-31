import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { usePress, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useT } from '@zero1/i18n';
import { usePlaces } from '../kit/match/places.ts';
import type { Side } from '../kit/match/rules.ts';
import { SIDE_NAMES } from '../kit/match/strings.ts';
import { Arrows, Token } from './BoardParts.tsx';
import { colOf, countOf, darkCount, EMPTY, isKing, isOf, nameOf, rowOf, sideOf, type Cells, type Size } from './board.ts';
import './draughts.css';
import { flyOff, FLIGHT, HOP, hopUp, shake, travel, WALK } from './motion.ts';
import type { DraughtsMove } from './rules.ts';
import { S } from './strings.ts';
import { useCarry, type Point } from './useCarry.ts';
import { finished, fitting, nextFrom, wayOver, wayTo } from './way.ts';

/** In squares: the edge of the board, and how thick it is. */
const RIM = 0.24;
const LIP = 0.14;
export const boardAspect = (size: Size) => (size + 2 * RIM) / (size + 2 * RIM + LIP);
/** Whoever comes this near to the middle of a square, in squares, means it. */
const NEAR = 0.5;
/** Every piece that is taken sounds a little higher than the one before. */
const SCALE = [72, 76, 79, 84, 88, 91, 96];

/** What the last move did, so that it can be seen. */
export interface Trace {
  /** From where, and every square where the piece came down. */
  path: readonly number[];
  took: readonly number[];
  gone: string;
  isCrowned: boolean;
  /** The move was taken back, and these pieces are there again. */
  returns?: readonly number[];
}

export interface BoardProps {
  size: Size;
  /** Pixels, with the edge. */
  width: number;
  /** Side 1 sits below. */
  isTurned: boolean;
  cells: Cells;
  turn: Side;
  /** Everything the rules allow, also while nobody may touch the board. */
  moves: readonly DraughtsMove[];
  isOpen: boolean;
  /** Goes up with every move. */
  count: number;
  trace: Trace | null;
  /** Taken pieces stay in the way until the move is over. */
  keepsTaken?: boolean;
  tip?: DraughtsMove | null;
  /** Only the piece of the tip is shown. */
  isTipShort?: boolean;
  /** A solution is shown: whatever is in the hand goes home. */
  isShowing?: boolean;
  /** Milliseconds of one hop at the most, for a long solution. */
  pace?: number;
  /** Pieces of this side dance. */
  dances?: Side | null;
  onMove(move: DraughtsMove): void;
  /** Somebody touched the board while it was not open. */
  onIdle?(): void;
  /** A piece cannot move, or not to this square. */
  onRefuse?(from: number, to: number | null): void;
  /** So many pieces are taken already in a move that is not over. */
  onHand?(taken: number): void;
  env: StageEnv;
  api: StageApi;
  children?: ReactNode;
}

/** A piece in the hand, and the squares it has been to in this move. */
interface Hand {
  at: number;
  steps: readonly number[];
  count: number;
}
const NOWHERE: readonly number[] = [];

/** A draughtboard: tap a piece and a square, pull it along its way, or use the arrow keys. */
export function Board(props: BoardProps) {
  const { size, width, isTurned, cells, turn, moves, isOpen, count, trace, keepsTaken = false, tip = null, isTipShort, isShowing, pace = Infinity, dances = null, onMove, onIdle, onRefuse, onHand, env, api, children } = props;
  const t = useT();
  const square = width / (size + 2 * RIM);
  const seenAt = (at: number): Point => (isTurned ? { x: size - 1 - colOf(size, at), y: size - 1 - rowOf(size, at) } : { x: colOf(size, at), y: rowOf(size, at) });
  const squares = Array.from({ length: darkCount(size) }, (_, at) => seenAt(at));
  // Two rows shifted by one square: for the arrow keys the squares of a row stand right below those above.
  const places = usePlaces(squares.map(({ x, y }) => ({ x: Math.floor(x / 2), y })), moves[Math.floor(moves.length / 2)]?.from ?? 0);
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const pieces = useRef(new Map<number, HTMLElement>());

  const [choice, setChoice] = useState<Hand | null>(null);
  /** The way a finger is going just now. */
  const [ahead, setAhead] = useState<readonly number[]>(NOWHERE);
  const [seenTip, setSeenTip] = useState(tip);
  if (seenTip !== tip) {
    setSeenTip(tip);
    if (tip && choice && (choice.at !== tip.from || choice.steps.some((at, i) => tip.path[i] !== at))) setChoice(null);
  }
  const hand = !isShowing && choice?.count === count && fitting(moves, choice.at, choice.steps).length > 0 ? choice : null;
  const steps = hand?.steps ?? NOWHERE;
  const standing = hand ? (steps.at(-1) ?? hand.at) : null;
  const tookOn = (way: readonly number[]) => (hand && way.length > 0 ? (fitting(moves, hand.at, way)[0]?.took.slice(0, way.length) ?? []) : []);
  const taken = tookOn(steps);
  const isMidway = steps.length > 0;

  /** What stands on the board now, in the middle of a move as well. */
  const shown = [...cells];
  if (hand && isMidway) {
    shown[hand.at] = EMPTY;
    if (!keepsTaken) for (const at of taken) shown[at] = EMPTY;
    shown[standing!] = cells[hand.at]!;
  }
  const doomed = new Set([...(keepsTaken ? taken : []), ...tookOn(ahead).slice(steps.length)]);
  const flights = isMidway ? (keepsTaken ? [] : taken.map((at) => ({ at, letter: cells[at]! }))) : (trace?.took ?? []).map((at, i) => ({ at, letter: trace!.gone[i]! }));

  const targets = hand ? nextFrom(moves, hand.at, steps) : new Set<number>();
  const prey = new Set(hand ? fitting(moves, hand.at, steps).flatMap(({ took }) => took.slice(steps.length, steps.length + 1)) : []);
  const canMove = new Set(isOpen ? moves.map(({ from }) => from) : []);
  const canTake = new Set(isOpen ? moves.flatMap(({ from, took }) => (took.length > 0 ? [from] : [])) : []);

  const { reducedMotion: isCalm, speed } = env;
  const landed = useEffectOnce();
  /* What has moved is seen: hop by hop, from where it was or from where a finger let it go. */
  const before = useRef({ count, steps: 0 });
  const dropped = useRef<Point | null>(null);
  useLayoutEffect(() => {
    const was = before.current;
    const drop = dropped.current;
    before.current = { count, steps: steps.length };
    dropped.current = null;
    landed.stop();
    onHand?.(taken.length);
    const isStep = count === was.count;
    if (isStep ? steps.length <= was.steps : count < was.count || !trace) return;
    const path = isStep ? [hand!.at, ...steps] : trace!.path;
    const tookNow = isStep ? taken : trace!.took;
    const first = Math.min(was.steps, path.length - 2);
    const last = path.at(-1)!;
    const isTaking = tookNow.length > 0;
    const hop = Math.min((isTaking ? HOP : WALK) / speed, pace);
    const way = drop ? [last] : path.slice(first);
    const element = pieces.current.get(last);
    const points = [...(drop ? [drop] : []), ...way.map((at) => squares[at]!)].map(({ x, y }) => ({ x: x - squares[last]!.x, y: y - squares[last]!.y }));
    const time = drop ? hop / 2 : hop;
    const plate = root.current!.closest('.mt-table, .dr-puzzle')?.querySelector(`[data-tray="${turnOf(isStep, turn, trace, cells)}"]`);
    if (!isCalm) {
      if (element && points.length > 1) travel(element, points, square, time, isTaking);
      const skips = keepsTaken ? 0 : was.steps;
      root.current!.querySelectorAll<HTMLElement>('.dr-gone').forEach((one, i) => {
        if (i >= skips) flyOff(one, plate, (drop ? i - skips : Math.max(0, i - first) + 0.45) * (drop ? 60 : time), FLIGHT / speed);
      });
    }
    const hops = path.length - 1 - first;
    for (let i = 0; i < hops; i++) {
      landed.after(drop ? i * 90 : (i + 1) * time, () => {
        if (isTaking) api.note(SCALE[Math.min(SCALE.length - 1, first + i)]!, { instrument: 'marimba' });
        api.sfx(isTaking ? 'pick' : 'drop');
        if (i === hops - 1 && !isStep && trace!.isCrowned) {
          for (const [k, pitch] of [79, 84, 91].entries()) landed.after(k * 90, () => api.note(pitch, { instrument: 'xylophone' }));
          api.sparkle(pieces.current.get(last) ?? null);
        }
      });
    }
    // Only a new move, or a new step of one, has something to show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, steps.length]);

  const go = (from: number, way: readonly number[]) => {
    const move = finished(moves, from, way);
    setAhead(NOWHERE);
    if (move) return onMove(move);
    setChoice({ at: from, steps: way, count });
    api.announce(t(S.moved, { from: nameOf(size, from), to: nameOf(size, way.at(-1)!) }));
  };
  const pickUp = (at: number | null) => {
    setChoice(at === null ? null : { at, steps: NOWHERE, count });
    api.sfx(at === null ? 'drop' : 'pick');
  };
  const refuse = (from: number, to: number | null = null) => {
    api.sfx('bump');
    if (!isCalm) {
      shake(pieces.current.get(from));
      // Whoever has to take instead says so.
      if (!hand) for (const at of canTake) hopUp(pieces.current.get(at));
    }
    onRefuse?.(from, to);
  };
  const press = usePress<HTMLButtonElement>((button) => {
    const at = Number(button.dataset.place);
    if (!isOpen) {
      if (!isCalm) shake(pieces.current.get(at));
      return onIdle?.();
    }
    if (hand) {
      const way = wayTo(moves, hand.at, steps, at) ?? wayOver(moves, hand.at, steps, at);
      if (way) return go(hand.at, way);
      // The piece itself, or where it came from: no, not this way.
      if (at === standing || at === hand.at) return pickUp(null);
      if (isMidway) return refuse(standing!);
    }
    if (canMove.has(at)) return pickUp(at);
    if (isOf(shown[at]!, turn)) return refuse(at);
    if (hand) return refuse(standing!, at);
    if (shown[at] !== EMPTY) return refuse(at);
    // Nothing is there. The pieces that can move say so.
    api.sfx('tap');
    if (!isCalm) for (const from of canMove) hopUp(pieces.current.get(from));
  });

  /** What a finger has done since it picked the piece up. Kept outside of React, because fingers are quicker. */
  const pull = useRef<{ from: number; steps: readonly number[]; trail: number[]; way: readonly number[] }>({ from: 0, steps: NOWHERE, trail: [], way: NOWHERE });
  const squareNear = ({ x, y }: Point, near: number) => squares.findIndex((place) => Math.hypot(place.x + 0.5 - x, place.y + 0.5 - y) < near);
  const carry = useCarry({
    square,
    pick(point) {
      const at = squareNear(point, 0.72);
      return isOpen && (at === standing || (!isMidway && canMove.has(at))) ? at : null;
    },
    element: (at) => pieces.current.get(at) ?? null,
    onLift(at) {
      const isOn = hand !== null && at === standing;
      pull.current = isOn ? { from: hand.at, steps, trail: [], way: steps } : { from: at, steps: NOWHERE, trail: [], way: NOWHERE };
      if (!isOn) pickUp(at);
    },
    onOver(point) {
      const { from, steps: done, trail } = pull.current;
      const at = squareNear(point, NEAR);
      if (at < 0 || at === trail.at(-1) || (trail.length === 0 && at === (done.at(-1) ?? from))) return;
      const way = wayTo(moves, from, done, at, trail);
      trail.push(at);
      if (!way) return;
      pull.current.way = way;
      setAhead(way);
    },
    onDrop(point) {
      const { from, steps: done, trail } = pull.current;
      setAhead(NOWHERE);
      // The nearest square that lies on a way.
      const near = squares
        .map((place, at) => ({ at, away: Math.hypot(place.x + 0.5 - point.x, place.y + 0.5 - point.y) }))
        .filter(({ away }) => away < 0.95)
        .sort((one, two) => one.away - two.away);
      const home = done.at(-1) ?? from;
      for (const { at } of near) {
        const way = wayTo(moves, from, done, at, trail.slice(0, trail.lastIndexOf(at) < 0 ? undefined : trail.lastIndexOf(at)));
        if (way) {
          dropped.current = { x: point.x - 0.5, y: point.y - 0.5 };
          return go(from, way);
        }
        if (at === home) return;
      }
      if (near[0]) refuse(home, near[0].at);
    },
    onCancel: () => setAhead(NOWHERE),
  });

  const labelOf = (at: number) => {
    const letter = shown[at]!;
    const what = letter === EMPTY ? t(S.empty) : t(S.piece, { piece: t(isKing(letter) ? S.king : S.man), side: t(SIDE_NAMES[sideOf(letter)]) });
    return t(targets.has(at) || (!hand && canMove.has(at)) ? S.canGo : S.holds, { place: nameOf(size, at), what });
  };
  const styleOf = (at: number) => ({ '--x': squares[at]!.x, '--y': squares[at]!.y }) as CSSProperties;
  const walked = new Set(isMidway ? [hand!.at, ...steps] : trace && !trace.returns ? [trace.path[0], trace.path.at(-1)] : []);
  const isFresh = !isMidway && trace !== null && !trace.returns;
  return (
    <div
      ref={root}
      className="dr-board"
      role="group"
      aria-label={t(S.board)}
      data-open={isOpen || undefined}
      style={{ '--c': `${square}px`, '--rim': RIM, '--lip': LIP, '--size': size, '--z1-speed': speed } as CSSProperties}
      onKeyDown={(event: KeyboardEvent) => event.key === 'Escape' && hand && pickUp(null)}
    >
      <div ref={area} className="dr-area" {...carry}>
        {squares.map((_, at) => (
          <span
            key={at}
            className="dr-square"
            style={styleOf(at)}
            data-last={walked.has(at) || undefined}
            data-glow={(tip?.from === at && !isMidway) || undefined}
            data-chosen={at === standing || undefined}
            data-prey={prey.has(at) || undefined}
            data-target={isOpen && targets.has(at) ? (prey.size > 0 ? 'take' : 'walk') : undefined}
          />
        ))}
        {tip && !isTipShort && <Arrows path={[tip.from, ...tip.path].slice(steps.length)} size={size} seenAt={seenAt} />}
        <div className="dr-pieces" aria-hidden="true">
          {shown.map((letter, at) =>
            letter === EMPTY ? null : (
              <Token
                key={at}
                ref={(element) => void (element ? pieces.current.set(at, element) : pieces.current.delete(at))}
                letter={letter}
                style={styleOf(at)}
                look={at === standing ? 'chosen' : doomed.has(at) ? 'doomed' : !hand && !tip && canTake.has(at) ? 'taker' : !hand && !tip && canMove.has(at) ? 'movable' : undefined}
                invites={count === 0 && !hand && !tip && canMove.has(at)}
                dances={dances !== null && isOf(letter, dances)}
                returns={trace?.returns?.includes(at)}
                crownedAfter={isFresh && trace.isCrowned && trace.path.at(-1) === at ? Math.min(trace.took.length > 0 ? HOP : WALK, pace * speed) * (trace.path.length - 1) : undefined}
              />
            ),
          )}
          {flights.map(({ at, letter }) => (
            <Token key={`gone ${at}`} letter={letter} style={styleOf(at)} isGone />
          ))}
        </div>
        {squares.map((_, at) => (
          <button key={at} type="button" className="dr-place" style={styleOf(at)} aria-label={labelOf(at)} aria-pressed={at === standing || undefined} {...press} {...places.of(at)} />
        ))}
      </div>
      {children}
    </div>
  );
}

/** Whose pieces were taken: the side that has not moved. */
const turnOf = (isStep: boolean, turn: Side, trace: Trace | null, cells: Cells): Side => (isStep ? (turn === 0 ? 1 : 0) : trace!.gone ? sideOf(trace!.gone[0]!) : countOf(cells, turn) > 0 ? turn : 0);

/** Sounds that come with the hops. They fall silent when something new begins, and when the board goes. */
function useEffectOnce() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);
  return { stop, after: (ms: number, what: () => void) => void timers.current.push(setTimeout(what, ms)) };
}
