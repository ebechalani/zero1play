import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import type { StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useNumberVoice } from '../counting/counting.ts';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { growing } from '../kit/match/search.ts';
import { useMatch } from '../kit/match/useMatch.ts';
import { MarbleBoard, type Rolling } from './Board.tsx';
import './last-marble.css';
import type { LastMarbleConfig, LastMarbleRound } from './logic.ts';
import { isLost, marbleRules, sumOf } from './nim.ts';
import { strengthOf } from './strength.ts';
import { S, WORDS } from './strings.ts';
import { goneAfter, layBoard } from './tracks.ts';

export function Stage({ round, roundIndex, roundCount, env, api }: StageProps<LastMarbleConfig, LastMarbleRound>) {
  const { t, n } = useLocale();
  const say = useNumberVoice(api);
  const { rows, most, last } = round;
  const rules = useMemo(() => marbleRules({ most, last }), [most, last]);
  const board = useMemo(() => layBoard(rows), [rows]);
  const isLong = rows.length === 1;
  // Zero always has the ring, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const [rolling, setRolling] = useState<Rolling | null>(null);
  const match = useMatch({
    rules,
    start: { rows, turn: round.begins === 'child' ? child : other(child) },
    child,
    seed: round.seed,
    strength: growing(strengthOf(round.friend), roundIndex, roundCount),
    tips: strengthOf('strong'),
    takes: ({ row, take }, state) => goneAfter(board.tracks[row]!, state.rows[row]! - take, take),
    describe: ({ row, take }, state) => {
      const what = t(S.taken, { n: n(take), left: n(state.rows[row]! - take) });
      return isLong ? what : t(S.inRow, { row: n(row + 1), what });
    },
    onMove: ({ row, take }, _by, state) => {
      const left = state.rows[row]! - take;
      setRolling((before) => ({ id: (before?.id ?? 0) + 1, row, left, take }));
      if (isLong && left > 0) say(left);
    },
    words: WORDS[last],
    env,
    api,
  });

  // A tip is more than a move: it says why. Where the friend can always win, there is nothing to say.
  const { tip, state } = match;
  const leaves = tip && isLong && !isLost(state.rows, round) ? sumOf(state.rows) - tip.take : 0;
  const explain = useEffectEvent((count: number) => void api.say(t(S.trick, { n: n(count) })));
  useEffect(() => {
    if (leaves > 0) explain(leaves);
  }, [leaves]);

  return (
    <MatchTable match={match} env={env} aspect={board.width / board.height}>
      {(size) => <MarbleBoard match={match} round={round} board={board} rolling={rolling} size={size} env={env} api={api} />}
    </MatchTable>
  );
}
