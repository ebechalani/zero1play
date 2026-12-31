import { useMemo, useState } from 'react';
import { heard, useEnding, type StageProps } from '@zero1/engine-sdk';
import { backFor } from './backs.ts';
import { Board } from './Board.tsx';
import type { MemoryConfig, MemoryRound } from './logic.ts';
import './memory.css';
import { Together } from './Together.tsx';
import { useCards } from './useCards.ts';

type Props = StageProps<MemoryConfig, MemoryRound>;

export const Stage = (props: Props) => (props.round.match ? <Together {...props} match={props.round.match} /> : <Alone {...props} />);

function Alone({ config, round, roundIndex, env, api }: Props) {
  const [isHeard, setHeard] = useState(false);
  const cards = useCards({ config, round, env, api, onOver: (saying) => void heard(saying, env.speed).then(() => setHeard(true)) });
  const { table, looking, turned } = cards.play;
  const back = useMemo(() => backFor(env.theme, roundIndex), [env.theme, roundIndex]);
  useEnding(table.found.length * 2 === round.cards.length, isHeard, env, api);
  return <Board {...cards} dealt={round.cards} pairing={config.pairing} peek={round.peek} back={back} isInviting={looking === null && !round.peek && turned.length === 0} env={env} />;
}
