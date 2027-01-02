import { useMemo } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { lineRules, startOf } from './board.ts';
import { fallTime, LANDED } from './boards.ts';
import { FourBoard, fourAspect } from './FourBoard.tsx';
import { shapeOf, strengthOf } from './friends.ts';
import './line-up.css';
import type { LineUpConfig, LineUpRound } from './logic.ts';
import { S, WORDS } from './strings.ts';
import { ThreeBoard } from './ThreeBoard.tsx';

export function Stage({ round, roundIndex, roundCount, env, api }: StageProps<LineUpConfig, LineUpRound>) {
  const { t, n } = useLocale();
  const shape = useMemo(() => shapeOf(round), [round]);
  const rules = useMemo(() => lineRules(shape), [shape]);
  // Zero always has the rings, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const placeName = (move: number) => (shape.falls ? t(S.column, { n: n(move + 1) }) : t(S.place, { row: n(Math.floor(move / 3) + 1), col: n((move % 3) + 1) }));
  const match = useMatch({
    rules,
    start: startOf(shape, round.begins === 'child' ? child : other(child)),
    child,
    seed: round.seed,
    strength: strengthOf(round, roundIndex, roundCount),
    // At its best the friend never leaves a gap on the small board.
    isDrawBest: round.mode === 'three' && round.friend === 'strong',
    describe: placeName,
    // The friend waits until the piece of the child has landed.
    takes: shape.falls ? (move, state) => fallTime(Math.floor(rules.landing(state, move)! / shape.cols)) * LANDED : undefined,
    // A falling piece sounds when it lands.
    onMove: shape.falls ? () => api.sfx('whoosh') : undefined,
    words: WORDS,
    env,
    api,
  });
  const Board = shape.falls ? FourBoard : ThreeBoard;
  return (
    <MatchTable match={match} env={env} aspect={shape.falls ? fourAspect(shape) : 1}>
      {(size) => <Board match={match} rules={rules} shape={shape} size={size} isHeld={env.held} placeName={placeName} api={api} />}
    </MatchTable>
  );
}
