import { useEffect, useEffectEvent, useRef, type CSSProperties } from 'react';
import { usePress, type Size, type StageApi, type StageEnv } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { usePlaces } from '../kit/match/places.ts';
import type { Match } from '../kit/match/useMatch.ts';
import { refuse } from '../line-up/boards.ts';
import type { LastMarbleRound } from './logic.ts';
import { Marble, type MarbleKind } from './Marble.tsx';
import { sumOf, type Table, type Take } from './nim.ts';
import { S } from './strings.ts';
import { FOLLOW, rollTime, wayOut, type Board, type Spot } from './tracks.ts';

/** The marbles of a move, on their way out. */
export interface Rolling extends Take {
  id: number;
  /** So many stay in the row. */
  left: number;
}
interface MarbleBoardProps {
  match: Match<Table, Take>;
  round: LastMarbleRound;
  board: Board;
  /** The newest moves, the last one at the end: two quick children do not wait for each other’s marbles. */
  rolling: readonly Rolling[];
  size: Size;
  env: StageEnv;
  api: StageApi;
}

const lineOf = (spots: readonly Spot[]) => `M${spots.map(({ x, y }) => `${x} ${y}`).join('L')}`;
const at = ({ x, y }: Spot) => ({ '--x': x, '--y': y }) as CSSProperties;

/** Marbles in their grooves. Whoever touches one takes it, and all that lie in front of it. */
export function MarbleBoard({ match, round, board, rolling, size, env, api }: MarbleBoardProps) {
  const { t, n } = useLocale();
  const { state, moves, tip, count } = match;
  const { most, last, marked } = round;
  const across = board.tracks[0]!.spots.length;
  const isLong = board.tracks.length === 1;
  const left = sumOf(state.rows);
  const canTake = moves.length > 0;

  /** The one at the open end of the first row that still has marbles. */
  const firstRow = Math.max(0, state.rows.findIndex((marbles) => marbles > 0));
  const outermost = firstRow * across + Math.max(0, state.rows[firstRow]! - 1);
  const places = usePlaces(board.tracks.flatMap(({ spots }) => spots), outermost);
  const isThere = (place: number) => place % across < (state.rows[Math.floor(place / across)] ?? 0);
  const stop = isThere(places.at) ? places.at : outermost;

  // The marble somebody has just taken with a key is gone. The keys go on at the open end.
  const box = useRef<HTMLDivElement>(null);
  const wasInside = useRef(false);
  const comeBack = useEffectEvent(() => {
    if (wasInside.current && !box.current?.contains(document.activeElement)) box.current?.querySelector<HTMLElement>(`[data-place="${outermost}"]`)?.focus({ preventScroll: true });
  });
  useEffect(() => comeBack(), [count, canTake]);

  const press = usePress<HTMLButtonElement>((button) => {
    const place = Number(button.dataset.place);
    const row = Math.floor(place / across);
    if (!match.play({ row, take: state.rows[row]! - (place % across) }) && canTake) refuse(button.firstElementChild!, api);
  });
  /** In a long row the first marble is the last one. With three rows nobody knows it before the end. */
  const kindOf = (index: number, isOnly: boolean): MarbleKind => ((isLong ? index === 0 : isOnly) ? (last === 'loses' ? 'sleepy' : 'golden') : 'glass');

  return (
    <div
      ref={box}
      className="lm-board"
      role="group"
      aria-label={t(S.board)}
      style={{ '--u': `${size.width / board.width}px` } as CSSProperties}
      data-open={canTake || undefined}
      data-invite={(canTake && count === 0 && tip === null) || undefined}
      onFocus={() => (wasInside.current = true)}
      onBlur={({ relatedTarget, currentTarget }) => {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) wasInside.current = false;
      }}
    >
      <svg className="lm-grooves" viewBox={`0 0 ${board.width} ${board.height}`} aria-hidden="true">
        {board.tracks.map(({ spots, exit }, row) => (
          <g key={row}>
            <path className="lm-rim" d={lineOf([...spots, exit])} />
            <path className="lm-groove" d={lineOf([...spots, exit])} />
            <path className="lm-floor" d={lineOf([...spots, exit])} />
          </g>
        ))}
      </svg>
      {board.sign && (
        <span className="lm-sign" style={at(board.sign)} role="img" aria-label={t(S.left, { n: n(left) })}>
          <i />
          {n(left)}
        </span>
      )}
      {board.tracks.map((track, row) => {
        const marbles = state.rows[row]!;
        return (
          <div key={row} className="lm-track">
            {marked && track.spots.map((spot, index) => index % (most + 1) === (last === 'loses' ? 0 : most) && <i key={index} className="lm-golden" style={at(spot)} />)}
            {Array.from({ length: marbles }, (_, index) => {
              const take = marbles - index;
              const isNear = take <= most;
              const label = isNear ? t(S.take, { n: n(take) }) : t(S.far, { n: n(index + 1) });
              const isTip = tip !== null && tip.row === row && take <= tip.take;
              return (
                <button
                  key={index}
                  type="button"
                  className="lm-place"
                  style={{ ...at(track.spots[index]!), '--late': take } as CSSProperties}
                  data-near={(isNear && canTake) || undefined}
                  data-tip={isTip || undefined}
                  aria-label={isLong ? label : t(S.inRow, { row: n(row + 1), what: label })}
                  {...press}
                  {...places.of(row * across + index)}
                  tabIndex={row * across + index === stop ? 0 : -1}
                >
                  <Marble index={index * 5 + row * 2} kind={kindOf(index, left === 1)} number={isNear && canTake ? n(take) : undefined} />
                </button>
              );
            })}
            {rolling.map((move) => {
              // Whoever takes a move back has all its marbles in the row again.
              if (move.row !== row || move.left < marbles) return null;
              const isEnd = left === 0 && move === rolling.at(-1);
              return Array.from({ length: move.take }, (_, i) => {
                const index = move.left + i;
                return <Leaving key={`${move.id} ${index}`} way={wayOut(track, index)} late={(move.take - 1 - i) * FOLLOW} env={env} api={api} index={index * 5 + row * 2} kind={kindOf(index, isEnd && i === 0)} />;
              });
            })}
          </div>
        );
      })}
    </div>
  );
}

interface LeavingProps {
  way: Spot[];
  /** Milliseconds until it starts. */
  late: number;
  index: number;
  kind: MarbleKind;
  env: StageEnv;
  api: StageApi;
}

/** A marble that rolls along its groove and out of the board. */
function Leaving({ way, late, index, kind, env, api }: LeavingProps) {
  const element = useRef<HTMLSpanElement>(null);
  const roll = useEffectEvent(() => {
    const [from] = way as [Spot];
    const lengths = way.slice(1).map(({ x, y }, i) => Math.hypot(x - way[i]!.x, y - way[i]!.y));
    const whole = lengths.reduce((sum, length) => sum + length, 0);
    let [gone, angle] = [0, 0];
    const steps = way.map(({ x, y }, i) => {
      if (i > 0) {
        gone += lengths[i - 1]!;
        // Once round is as far as its edge is long.
        angle += (lengths[i - 1]! / (Math.PI * 0.9)) * 360 * (x < way[i - 1]!.x ? -1 : 1);
      }
      return { offset: gone / whole, transform: `translate(calc(var(--u) * ${x - from.x}), calc(var(--u) * ${y - from.y}))`, angle };
    });
    const timing: KeyframeAnimationOptions = { duration: rollTime(way.length - 1) / env.speed, delay: late / env.speed, easing: 'cubic-bezier(0.5, 0, 0.8, 0.8)', fill: 'both' };
    const { current } = element;
    if (env.reducedMotion || !current?.animate) return;
    current.animate(steps.map(({ offset, transform }) => ({ offset, transform })), timing);
    current.querySelector('.lm-glass')!.animate(steps.map(({ offset, angle }) => ({ offset, transform: `rotate(${angle}deg)` })), timing);
  });
  const sound = useEffectEvent(() => api.note(72 + [0, 4, 7, 12, 16][Math.round(late / FOLLOW) % 5]!, { instrument: 'marimba', seconds: 0.35 }));
  useEffect(() => {
    roll();
    const timer = setTimeout(sound, late / env.speed);
    return () => clearTimeout(timer);
  }, [late]);
  return (
    <span ref={element} className="lm-place lm-leaving" style={at(way[0]!)} aria-hidden="true">
      <Marble index={index} kind={kind} isAwake />
    </span>
  );
}
