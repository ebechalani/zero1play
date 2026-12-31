import { useEffect, useMemo, useRef, useState } from 'react';
import { useStageSize, type StageProps } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { MatchTable } from '../kit/match/MatchTable.tsx';
import { other, type Side } from '../kit/match/rules.ts';
import { backFor } from './backs.ts';
import { Board } from './Board.tsx';
import { tableAspect } from './board.ts';
import type { MemoryConfig, MemoryRound } from './logic.ts';
import { useCards } from './useCards.ts';
import { useDuel, useOpponent } from './useDuel.ts';
import { listenFor } from './useListening.ts';

type Props = StageProps<MemoryConfig, MemoryRound> & { match: NonNullable<MemoryRound['match']> };

/** Two take turns, at the table of all games for two. Whoever finds a pair goes on. */
export function Together({ config, round, roundIndex, env, api, match }: Props) {
  const { n } = useLocale();
  const stage = useRef<HTMLDivElement>(null);
  const size = useStageSize(stage);
  // Zero always has the rings, also when it is the friend.
  const child: Side = env.friend === 'zero' ? 1 : 0;
  const opponent = useOpponent(api, config.against === 'friend' ? 'beside' : 'friend');
  const isShared = opponent[0] === 'beside';
  const [nudge, setNudge] = useState(0);
  const cards = useCards({
    config, round, env, api,
    begins: match.begins === 'child' ? child : other(child),
    child: isShared ? undefined : child,
    onWait: () => setNudge(nudge + 1),
  });
  const { play, marks, box } = cards;
  const duel = useDuel({ play, dealt: round.cards, match, child, opponent, listen: listenFor(config), nudge, onRestart: marks.clear, env, api });

  // The big button has gone, and whoever plays with keys is back at the cards.
  const { ending } = duel;
  const wasChoice = useRef(false);
  useEffect(() => {
    if (wasChoice.current && !ending) box.current?.querySelector<HTMLElement>('.mem-card')?.focus({ preventScroll: true });
    wasChoice.current = ending?.isChoice ?? false;
  }, [ending, box]);

  // The sides are blue and orange, so the backs are not.
  const back = useMemo(() => backFor(env.theme, roundIndex, ['purple', 'turquoise', 'coral', 'leaf', 'pink']), [env.theme, roundIndex]);
  /** The child’s own taps. The friend turns its cards itself. */
  const turn: typeof play.turn = (card) => play.turn(card, isShared ? undefined : child);
  const pairs = (side: Side) => (
    <span className="mem-score" key={duel.score[side]}>
      <i />
      {n(duel.score[side])}
    </span>
  );
  return (
    <div ref={stage} className="mem-duel">
      {size.width > 0 && (
        <MatchTable match={duel} env={env} aspect={tableAspect(size, round.cards.length)} extra={pairs}>
          {() => (
            // Words and arrow keys follow the language, also at a table that is never mirrored.
            <div className="mem-field" dir={env.dir}>
              <Board
                {...cards}
                play={{ ...play, turn }}
                dealt={round.cards}
                pairing={config.pairing}
                peek={false}
                back={back}
                isInviting={play.turned.length === 0 && (isShared || duel.turn === child)}
                env={env}
              />
            </div>
          )}
        </MatchTable>
      )}
    </div>
  );
}
