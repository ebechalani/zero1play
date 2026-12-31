import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Drawing } from '@zero1/art';
import { usePress, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Piece, PlaceMark, type PieceLook } from '../kit/match/Piece.tsx';
import { usePlaces } from '../kit/match/places.ts';
import { other, type Side } from '../kit/match/rules.ts';
import type { Match } from '../kit/match/useMatch.ts';
import type { Board as Wood } from './board.ts';
import { boardDrawing, LID, SAILS, WINGS } from './drawings.ts';
import { LOOKS, slotOf, type Racks } from './layout.ts';
import { Lines, type Shine } from './Lines.tsx';
import type { MillRound } from './logic.ts';
import { takenBy } from './Rack.tsx';
import { EMPTY, placeOf, type MillMove, type MillRules, type MillState } from './rules.ts';
import { S } from './strings.ts';
import { useCarry } from './useCarry.ts';
import { isCalm, useTravel } from './useTravel.ts';

const DRAWN = new Map<Wood, string>();
function woodOf(board: Wood): string {
  const known = DRAWN.get(board) ?? boardDrawing(board);
  DRAWN.set(board, known);
  return known;
}

const shake = (element: Element | null | undefined) =>
  !isCalm() && element?.animate([0, -9, 9, -5, 5, 0].map((x) => ({ transform: `translateX(${x}%)` })), { duration: 380, easing: 'ease-out' });
const hop = (element: Element) => !isCalm() && element.animate([{ transform: 'none' }, { transform: 'translateY(-16%)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });

/** Whoever lets go this near to a place, in units, means it. */
const NEAR = 0.72;

export interface BoardProps {
  match: Match<MillState, MillMove>;
  rules: MillRules;
  round: MillRound;
  racks: Racks;
  rack(side: Side): ReactNode;
  /** Pixels from one place to the next. */
  unit: number;
  /** The child sits on the right. The board itself is never mirrored. */
  isMirrored: boolean;
  placeName(at: number): string;
  env: StageEnv;
  api: StageApi;
  children?: ReactNode;
}

/** The board of wood: tap a place, tap or pull a piece, or walk with the arrow keys. */
export function Board({ match, rules, round, racks, rack, unit, isMirrored, placeName, env, api, children }: BoardProps) {
  const { t, spoken } = useLocale();
  const { board } = rules;
  const { state, moves, count, last, tip, outcome, child } = match;
  const { cells, turn, hand, isMill } = state;
  const { rim, piece } = LOOKS[board.name];
  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const places = usePlaces(board.places, Math.floor(board.places.length / 2));
  const [choice, setChoice] = useState<{ at: number; count: number } | null>(null);
  /** A piece in a mill was touched: its mill explains why it cannot be taken. */
  const [guard, setGuard] = useState<{ at: number; count: number } | null>(null);
  const hasSaid = useRef(false);

  const isOpen = moves.length > 0;
  const isPutting = isOpen && !isMill && hand[turn] > 0;
  const targets = new Set<number>();
  const movable = new Set<number>();
  const takable = new Set<number>();
  const chosen = isOpen && choice?.count === count ? choice.at : null;
  for (const move of moves) {
    if ('take' in move) takable.add(move.take);
    else if (move.from === undefined) targets.add(move.to);
    else {
      movable.add(move.from);
      if (move.from === chosen) targets.add(move.to);
    }
  }

  const lastTo = last && 'to' in last ? last : null;
  const lastTake = last && 'take' in last ? last : null;
  /** Whoever moved last. After a mill the same side moves again. */
  const mover = lastTo && isMill && board.name !== 'three' ? turn : other(turn);
  const dropped = useTravel(root, {
    count,
    move: last,
    target: lastTake ? `[data-slot="${mover} ${board.men - takenBy(mover, board, state)}"] > .ml-waits` : lastTo ? `.ml-piece[data-at="${lastTo.to}"]` : '',
    source: lastTake ? `.ml-place[data-place="${lastTake.take}"] > .ml-spot` : lastTo?.from === undefined ? `[data-slot="${mover} ${hand[mover]}"]` : `.ml-place[data-place="${lastTo.from}"] > .ml-spot`,
    isFlight: lastTo?.from !== undefined && !board.near[lastTo.from]!.includes(lastTo.to),
    speed: env.speed,
  });

  const pieceAt = (at: number) => area.current?.querySelector<HTMLElement>(`.ml-piece[data-at="${at}"]`);
  const refuse = (at: number) => {
    api.sfx('bump');
    shake(pieceAt(at));
  };
  /** Nothing can be done here. Whatever can be done somewhere else says so. */
  const beckon = () => {
    if (!isOpen) return void match.play({ to: -1 });
    api.sfx('tap');
    const inHand = root.current?.closest('.ml-stage')?.querySelector('.ml-waits[data-next]');
    for (const at of isMill ? takable : chosen !== null ? [chosen] : movable) if (pieceAt(at)) hop(pieceAt(at)!);
    if (isPutting && inHand) hop(inHand);
  };
  const choose = (at: number | null) => {
    setChoice(at === null ? null : { at, count });
    api.sfx(at === null ? 'drop' : 'pick');
  };
  const protect = (at: number) => {
    refuse(at);
    setGuard({ at, count });
    api.announce(t(S.safe));
    if (hasSaid.current) return;
    hasSaid.current = true;
    void api.say(spoken(S.safe));
  };
  const touch = (at: number) => {
    const isFull = cells[at] !== EMPTY;
    if (isMill && isOpen) {
      if (takable.has(at)) match.play({ take: at });
      else if (cells[at] === String(other(turn))) protect(at);
      else beckon();
    } else if (targets.has(at)) match.play(chosen === null ? { to: at } : { from: chosen, to: at });
    else if (movable.has(at)) choose(at === chosen ? null : at);
    else if (isOpen && isFull) refuse(at);
    else if (isPutting) shake(root.current?.querySelector('.ml-lid'));
    else beckon();
  };
  const press = usePress<HTMLButtonElement>((button) => touch(Number(button.dataset.place)));
  const wood = usePress<HTMLDivElement>(beckon);

  const carry = useCarry({
    pick(target) {
      const at = target.closest<HTMLElement>('.ml-place')?.dataset.place;
      if (at !== undefined) return movable.has(Number(at)) ? (pieceAt(Number(at)) ?? null) : null;
      return target.closest<HTMLElement>('.ml-waits[data-next]');
    },
    onLift(element) {
      const { at } = element.dataset;
      if (at === undefined) api.sfx('pick');
      else if (Number(at) !== chosen) choose(Number(at));
    },
    onDrop(element) {
      const from = element.dataset.at === undefined ? undefined : Number(element.dataset.at);
      const [box, wood] = [element.getBoundingClientRect(), area.current!.getBoundingClientRect()];
      const [x, y] = [(box.x + box.width / 2 - wood.x) / unit - rim, (box.y + box.height / 2 - wood.y) / unit - rim];
      let [best, distance] = [null as MillMove | null, NEAR];
      for (const move of moves) {
        if (!('to' in move) || move.from !== from) continue;
        const { x: px, y: py } = board.places[move.to]!;
        if (Math.hypot(px - x, py - y) < distance) [best, distance] = [move, Math.hypot(px - x, py - y)];
      }
      if (!best) {
        api.sfx('drop');
        return false;
      }
      dropped.current = box;
      return match.play(best);
    },
  });

  /* ---------- What shines ---------- */

  const closed = isMill && lastTo ? rules.millsAt(cells, lastTo.to) : [];
  const line = new Set(closed.flat());
  const guarding = guard?.count === count ? rules.millsAt(cells, guard.at) : [];
  const shines: Shine[] = [
    ...(round.shows && isOpen && !isMill ? rules.almost(state).map(({ mill, side }) => ({ line: mill, kind: 'almost' as const, side })) : []),
    ...[...closed, ...guarding].map((mill) => ({ line: mill, kind: 'mill' as const })),
    // Whoever may fly needs no lines.
    ...(chosen === null || rules.canFly(state, turn) ? [] : [...targets].map((to) => ({ line: [chosen, to], kind: 'way' as const }))),
    ...(tip && 'to' in tip && tip.from !== undefined ? [{ line: [tip.from, tip.to], kind: 'tip' as const }] : []),
  ];
  const tipped = new Set(tip ? [placeOf(tip), ...('to' in tip && tip.from !== undefined ? [tip.from] : [])] : []);
  const lookOf = (at: number, side: Side): PieceLook => {
    if (line.has(at) || (outcome === side && round.board !== 'three')) return 'winning';
    if (at === chosen) return 'chosen';
    if (movable.has(at) && chosen === null) return 'movable';
    return lastTo?.to === at && outcome === null ? 'last' : 'idle';
  };
  /** At the beginning, and after every mill, pieces lean towards a free place: this is how they move. */
  const leansTo = (at: number) => (movable.has(at) && chosen === null && tip === null && state.quiet <= 1 ? board.near[at]!.find((to) => cells[to] === EMPTY) : undefined);

  const pieces = [...cells].flatMap((cell, at) => (cell === EMPTY ? [] : [{ at, side: Number(cell) as Side }]));
  const style = (at: number) => ({ '--x': board.places[at]!.x, '--y': board.places[at]!.y }) as CSSProperties;
  const label = (at: number) => {
    const what = cells[at] === EMPTY ? t(S.empty) : match.names[Number(cells[at]) as Side];
    return t(takable.has(at) ? S.canTake : targets.has(at) ? S.canGo : S.holds, { place: placeName(at), what });
  };
  const turns = takenBy(0, board, state) + takenBy(1, board, state) + (isMill ? 1 : 0);
  const isEmpty = hand[0] + hand[1] === 2 * board.men;
  return (
    <div
      ref={root}
      className="ml-table"
      data-racks={racks}
      data-turned={isMirrored || undefined}
      data-board={board.name}
      style={{ '--u': `${unit}px`, '--rim': rim, '--span': board.span, '--piece': piece, '--slot': slotOf(board) } as CSSProperties}
      onKeyDown={(event: KeyboardEvent) => event.key === 'Escape' && chosen !== null && choose(null)}
      {...carry}
    >
      {racks !== 'plates' && <div className="ml-side" data-of="child">{rack(child)}</div>}
      <div ref={area} className="ml-area" role="group" aria-label={t(S.board)} data-open={isOpen || undefined} data-invites={(isPutting && isEmpty && tip === null) || undefined}>
        <div className="ml-wood" {...wood}>
          <Drawing svg={woodOf(board)} />
        </div>
        <Lines board={board} rim={rim} shines={shines} />
        {board.name !== 'three' && (
          <span key={turns} className="ml-sails" data-turns={(turns > 0 && (isMill || lastTake !== null)) || undefined}>
            <Drawing svg={SAILS} />
          </span>
        )}
        {board.places.map((_, at) => (
          <button key={at} type="button" className="ml-place" style={{ ...style(at), '--i': at } as CSSProperties} aria-label={label(at)} data-target={targets.has(at) || undefined} {...press} {...places.of(at)}>
            <span className="ml-spot">
              {tipped.has(at) && <PlaceMark kind="tip" />}
              {targets.has(at) && (
                <>
                  {!tipped.has(at) && <PlaceMark kind="possible" />}
                  <Piece side={turn} ghost className="ml-ghost" />
                </>
              )}
            </span>
          </button>
        ))}
        <div className="ml-pieces" aria-hidden="true">
          {pieces.map(({ at, side }) => {
            const to = leansTo(at);
            const lean = to === undefined ? undefined : { '--dx': Math.sign(board.places[to]!.x - board.places[at]!.x), '--dy': Math.sign(board.places[to]!.y - board.places[at]!.y) };
            return (
              <span key={at} className="ml-piece" data-at={at} data-take={takable.has(at) || undefined} data-safe={(isOpen && isMill && side !== turn && !takable.has(at)) || undefined} data-lifted={at === chosen || undefined} style={{ ...style(at), ...lean } as CSSProperties}>
                <span className="ml-body" data-leans={lean ? '' : undefined}>
                  {rules.canFly(state, side) && <Drawing svg={WINGS} className="ml-wings" />}
                  <Piece side={side} look={lookOf(at, side)} order={at % 5} />
                </span>
              </span>
            );
          })}
        </div>
        {round.lid && isEmpty && (
          <span className="ml-lid" style={style(Math.floor(board.places.length / 2))}>
            <Drawing svg={LID} />
          </span>
        )}
        {children}
      </div>
      {racks !== 'plates' && <div className="ml-side" data-of="friend">{rack(other(child))}</div>}
    </div>
  );
}
