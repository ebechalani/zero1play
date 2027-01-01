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
import { isLost, marbleRules, type Take } from './nim.ts';
import { strengthOf } from './strength.ts';
import { S, WORDS } from './strings.ts';
import { goneAfter, layBoard } from './tracks.ts';

/** Marbles of so many moves can be on their way at the same time. */
const SHOWN = 3;

export function Stage({ round, roundIndex, roundCount, env, api }: StageProps<LastMarbleConfig, LastMarbleRound>) {
  const { t, n, spoken } = useLocale();
  const { say } = useNumberVoice(api, env.held);
  const { rows, most, last } = round;
  const rules = useMemo(() => marbleRules({ most, last }), [most, last]);
  const board = useMemo(() => layBoard(rows), [rows]);
  const isLong = rows.length === 1;
  // Zero always has the ring, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const [rolling, setRolling] = useState<readonly Rolling[]>([]);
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
      // Moves that were taken back are forgotten.
      setRolling((before) => [...before.filter((one) => one.left >= state.rows[one.row]!).slice(1 - SHOWN), { id: (before.at(-1)?.id ?? 0) + 1, row, left, take }]);
      if (isLong && left > 0) say(left);
    },
    words: WORDS[last],
    env,
    api,
  });

  // A tip is more than a move: it says why. Where the friend can always win, there is nothing to say.
  const { tip, state } = match;
  const explain = useEffectEvent(({ row, take }: Take) => {
    if (isLost(state.rows, round)) return;
    const rest = state.rows.map((count, i) => (i === row ? count - take : count)).filter((count) => count > 0);
    if (isLong && rest.length > 0) void api.say(rest[0] === 1 ? spoken(S.trickOne) : spoken(S.trick, { n: String(rest[0]) }));
    else if (rest.length === 2 && rest[0] === rest[1] && rest[0]! > 1) void api.say(spoken(S.twins));
  });
  useEffect(() => {
    if (tip) explain(tip);
  }, [tip]);

  return (
    <MatchTable match={match} env={env} aspect={board.width / board.height}>
      {(size) => <MarbleBoard match={match} round={round} board={board} rolling={rolling} size={size} env={env} api={api} />}
    </MatchTable>
  );
}
