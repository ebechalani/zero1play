import { useState } from 'react';
import { scoreSession, type Activity, type PlayResult } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, Completion, langFor, Player } from '@zero1/player';
import { TryFrame } from '@zero1/studio/editor/Preview.tsx';
import { S } from './strings.ts';

interface LessonTryProps {
  title: string;
  /** One for each step. Undefined where the game does not exist any more. */
  games: readonly (Activity | undefined)[];
  start: number;
  onClose(): void;
}

/** One game after the other on the whole screen, exactly as children get them. Nothing that happens here is counted. */
export function LessonTry({ title, games, start, onClose }: LessonTryProps) {
  const { t, lang } = useLocale();
  const library = useLibrary();
  const [at, setAt] = useState({ index: start, run: 0 });
  const [result, setResult] = useState<PlayResult | null>(null);

  const game = games[at.index]!;
  const nextIndex = games.findIndex((one, i) => i > at.index && one);
  const next = games[nextIndex];
  const go = (index: number) => {
    setResult(null);
    setAt(({ run }) => ({ index, run: run + 1 }));
  };
  return (
    <TryFrame label={title} onClose={onClose}>
      {(way) => (
        <Player
          key={at.run}
          activity={game}
          library={library}
          lang={langFor(game, lang)}
          difficulty={game.difficulty}
          {...way}
          onFinish={setResult}
          onExit={onClose}
          outro={
            result && (
              <Completion
                stars={game.rules.scoring === 'stars' ? scoreSession(result, game.rules).stars : null}
                rewards={[]}
                next={next && { title: next.title, picture: <ActivityCover activity={next} plain />, onPlay: () => go(nextIndex) }}
                onAgain={() => go(at.index)}
                onBack={onClose}
                back={t(S.leaveTry)}
              />
            )
          }
        />
      )}
    </TryFrame>
  );
}
