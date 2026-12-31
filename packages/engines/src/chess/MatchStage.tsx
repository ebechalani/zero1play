import { useMemo, useRef, useState } from 'react';
import { Drawing } from '@zero1/art';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { isSameMove, type Side } from '../kit/match/rules.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { letterOf } from './board.ts';
import { Board, boardAspect, SLIDE } from './Board.tsx';
import { describeMove } from './describe.ts';
import { PIECES } from './drawings.ts';
import { dangerOf, pawnsStart, strengthOf, type Danger } from './friends.ts';
import type { ChessConfig, GameRound, PawnsRound } from './logic.ts';
import { isMate } from './mate.ts';
import { readPosition, START } from './notation.ts';
import { CHESS, chessRules, drawReason, type ChessMove, type ChessState, type DrawReason } from './rules.ts';
import { Says } from './Says.tsx';
import { GAME_WORDS, MINE, NAMES, PAWN_WORDS, S } from './strings.ts';
import { Taken } from './Taken.tsx';
import { traceOf } from './trace.ts';

const CHESS_START = readPosition(START);
const DRAWS: Record<DrawReason, (typeof S)['stuck']> = { stuck: S.stuck, few: S.few, long: S.long, again: S.again };
/** More often than this nobody wants to be warned about one move. */
const WARNINGS = 2;

/** Chess, or the battle of the pawns, against the friend or between two children. Light always begins. */
export function MatchStage({ config, round, roundIndex, roundCount, env, api }: StageProps<ChessConfig, GameRound | PawnsRound>) {
  const { t, spoken } = useLocale();
  const isGame = round.mode === 'game';
  const size = round.mode === 'pawns' ? round.size : 8;
  const rules = useMemo(() => chessRules(isGame ? CHESS : { cols: size, rows: size, goal: 'cross', jumps: size === 8 }), [isGame, size]);
  const start = useMemo(() => (round.mode === 'pawns' ? pawnsStart(round) : CHESS_START), [round]);
  const child: Side = round.begins === 'child' ? 0 : 1;
  const [reason, setReason] = useState<DrawReason>('again');
  const describe = (move: ChessMove, state: ChessState) => describeMove(t, state, move, size, size);
  const match = useMatch({
    rules,
    start,
    child,
    seed: round.seed,
    strength: strengthOf(round, roundIndex, roundCount),
    describe,
    takes: () => SLIDE,
    onMove(move, _, state) {
      const next = rules.play(state, move);
      setReason(drawReason(rules, next));
      const isCheck = rules.inCheck(next) >= 0;
      api.sfx(next.took >= 0 ? 'flip' : 'drop');
      // The end has its own words.
      if (isCheck && rules.outcome(next) === null) {
        api.note(76, { instrument: 'marimba' });
        void api.say(spoken(S.check));
      }
    },
    sides: [S.white, S.black],
    words: isGame ? { ...GAME_WORDS, draw: DRAWS[reason] } : PAWN_WORDS,
    env,
    api,
  });
  const { state, count, tip, outcome } = match;

  /* The friend speaks up before a big piece is lost. Whoever plays the same move again means it. */
  const [warning, setWarning] = useState<{ count: number; danger: Danger; move: ChessMove } | null>(null);
  const told = useRef<{ count: number; moves: ChessMove[] }>({ count: -1, moves: [] });
  const danger = warning?.count === count && match.moves.length > 0 && tip === null ? warning.danger : null;
  const isRisky = (move: ChessMove): boolean => {
    if (round.mode !== 'game' || !round.warns || match.partner !== 'friend' || match.moves.length === 0) return false;
    if (told.current.count !== count) told.current = { count, moves: [] };
    const { moves } = told.current;
    if (moves.length >= WARNINGS || moves.some((one) => isSameMove(one, move)) || !match.moves.some((one) => isSameMove(one, move))) return false;
    const found = dangerOf(rules, state, move);
    if (!found) return false;
    moves.push(move);
    setWarning({ count, danger: found, move });
    const text = { by: spoken(NAMES[found.by]), mine: spoken(MINE[found.victim]) };
    api.sfx('hint');
    api.mascot('surprised', 2500);
    api.announce(t(S.danger, { by: t(NAMES[found.by]), mine: t(MINE[found.victim]) }));
    void api.say(spoken(S.danger, text));
    return true;
  };

  const sign = (side: Side) => <Drawing svg={PIECES[letterOf(isGame ? 'king' : 'pawn', side)]!} className="size-full" />;
  const isTurned = child === 1;
  return (
    <MatchTable match={match} env={env} aspect={boardAspect(size, size, config.letters)} sign={sign} extra={(side) => <Taken by={side} taken={state.taken} />}>
      {({ width }) => (
        <Board
          cols={size}
          rows={size}
          width={width}
          letters={config.letters}
          isTurned={isTurned}
          cells={state.cells}
          moves={match.moves}
          count={count}
          trace={traceOf(state, match.last)}
          check={outcome === null || isMate(rules, state) ? rules.inCheck(state) : -1}
          isMate={outcome !== null}
          arrows={[...(tip ? [{ from: tip.from, to: tip.to, kind: 'tip' as const }] : []), ...(danger ? [{ from: danger.from, to: danger.at, kind: 'danger' as const }] : [])]}
          invites={count === 0 && match.moves.length > 0 && tip === null}
          onMove={(move) => !isRisky(move) && match.play(move)}
          api={api}
        >
          {danger && <Says where={isBelow(danger.at, size, isTurned) ? 'top' : 'bottom'}>{t(S.danger, { by: t(NAMES[danger.by]), mine: t(MINE[danger.victim]) })}</Says>}
        </Board>
      )}
    </MatchTable>
  );
}

/** Words go to the other half of the board. */
const isBelow = (at: number, size: number, isTurned: boolean) => Math.floor(at / size) >= size / 2 !== isTurned;
