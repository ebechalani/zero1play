import { useMemo, useState } from 'react';
import { Drawing } from '@zero1/art';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { Board, boardAspect } from './Board.tsx';
import { countOf, isOf, nameOf, rowOf, startCells } from './board.ts';
import { DISCS } from './drawings.ts';
import { strengthOf } from './friends.ts';
import type { DraughtsConfig, GameRound } from './logic.ts';
import { FLIGHT, HOP, WALK } from './motion.ts';
import { beginningWith, draughtsRules, QUIET_LIMIT, type DraughtsMove } from './rules.ts';
import { Says } from './Says.tsx';
import { S } from './strings.ts';
import { Taken } from './Taken.tsx';

/** A match against the friend or between two children. */
export function GameStage({ round, roundIndex, roundCount, env, api }: StageProps<DraughtsConfig, GameRound>) {
  const { t, n, spoken } = useLocale();
  const { size, form, mustTake } = round;
  const rules = useMemo(() => draughtsRules({ size, form, mustTake }), [size, form, mustTake]);
  // Zero always has the rings, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const start = useMemo(() => beginningWith(startCells(size), round.begins === 'child' ? child : other(child)), [size, round, child]);
  const [isLong, setIsLong] = useState(false);
  const match = useMatch({
    rules,
    start,
    child,
    seed: round.seed,
    strength: strengthOf(round, roundIndex, roundCount),
    describe({ from, path, took }) {
      const [one, two] = [nameOf(size, from), nameOf(size, path.at(-1)!)];
      return took.length > 0 ? t(S.took, { from: one, to: two, n: n(took.length) }) : t(S.moved, { from: one, to: two });
    },
    takes: ({ path, took }) => (took.length > 0 ? path.length * HOP + FLIGHT / 2 : WALK),
    // The board makes the sounds, one for every hop.
    onMove: (move, _, state) => setIsLong(rules.play(state, move).quiet >= QUIET_LIMIT),
    words: { draw: isLong ? S.long : S.again },
    env,
    api,
  });
  const { state, count, last, outcome } = match;
  const { cells, turn } = state;
  const moves = useMemo(() => (outcome === null ? rules.moves(state) : []), [rules, state, outcome]);

  /** Pieces that the hand has taken in a move that is not over yet. */
  const [inHand, setInHand] = useState(0);
  const total = countOf(startCells(size), 0);
  const takenBy = (side: Side) => total - countOf(cells, other(side)) + (side === turn ? inHand : 0);

  /* Why a piece has to wait: another one can take, or can take more. */
  const free = useMemo(() => draughtsRules({ size, form, mustTake: false }), [size, form]);
  const [reason, setReason] = useState<{ count: number; why: 'must' | 'most'; at: number } | null>(null);
  const explain = (from: number, to: number | null) => {
    if (!mustTake || !moves[0]?.took.length) return;
    const own = free.moves(state).filter((move) => move.from === from && (to === null || move.path.includes(to)));
    if (own.length === 0) return;
    const why = own.some(({ took }) => took.length > 0) ? 'most' : 'must';
    api.announce(t(S[why]));
    // Once in a move is enough for the ears.
    if (reason?.count !== count || reason.why !== why) void api.say(spoken(S[why]));
    setReason({ count, why, at: from });
  };
  const said = reason?.count === count && moves.length > 0 ? reason : null;
  const isTurned = child === 1;
  const isBelow = (at: number) => rowOf(size, at) >= size / 2 !== isTurned;

  return (
    <MatchTable
      match={match}
      env={env}
      aspect={boardAspect(size)}
      sign={(side) => <Drawing svg={DISCS[side]} className="size-full" />}
      extra={(side) => <Taken by={side} count={takenBy(side)} />}
    >
      {({ width }) => (
        <Board
          size={size}
          width={width}
          isTurned={isTurned}
          cells={cells}
          turn={turn}
          moves={moves}
          isOpen={match.moves.length > 0}
          count={count}
          trace={last && { path: [last.from, ...last.path], took: last.took, gone: state.gone, isCrowned: state.isCrowned }}
          keepsTaken={form === 'flying'}
          tip={match.tip}
          dances={outcome === 0 || outcome === 1 ? outcome : null}
          onMove={(move) => match.play(move)}
          onIdle={() => match.play(NOTHING)}
          onRefuse={explain}
          onHand={setInHand}
          env={env}
          api={api}
        >
          {said && <Says where={isBelow(said.at) && isOf(cells[said.at]!, turn) ? 'top' : 'bottom'}>{t(S[said.why])}</Says>}
        </Board>
      )}
    </MatchTable>
  );
}

/** No move at all: the kit lets the friend hop when it is still thinking. */
const NOTHING: DraughtsMove = { from: -1, path: [], took: [] };
