import { useState } from 'react';
import type { Activity } from '@zero1/core';
import { CharacterView, useLibrary, useReducedMotion } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { DialogueView, EndingView, Player, StoryCover, StoryPlace, StoryPlayer } from '@zero1/player';
import { ToyButton } from '@zero1/ui';
import { PresentPicture } from '../editor/PresentField.tsx';
import { TryFrame } from '../editor/Preview.tsx';
import { S as E } from '../editor/strings.ts';
import { useStudio } from '../host.tsx';
import { useStory } from './context.ts';
import { S } from './strings.ts';

/** The open scene as children see it. Its big button leads through the story here as well. */
export function Stage() {
  const { story, selected, select, lang, line, setLine, activityOf } = useStory();
  const { t } = useLocale();
  const scene = story.scenes.find(({ id }) => id === selected);
  const goOn = () => {
    const next = scene && scene.type !== 'ending' ? scene.next : null;
    if (next) select(next);
  };
  const activity = scene?.type === 'activity' ? activityOf(scene.activityId) : undefined;
  return (
    <div className="ed-screen st-stage" role="group" aria-label={t(E.preview)}>
      <LocaleProvider lang={lang}>
        {!scene ? (
          <StoryCover story={story} plain className="st-stage-cover" />
        ) : scene.type === 'dialogue' ? (
          <StoryPlace story={story} scene={scene} quiet>
            <DialogueView key={scene.id} scene={scene} index={line} quiet onNext={() => (line + 1 < scene.lines.length ? setLine(line + 1) : goOn())} />
          </StoryPlace>
        ) : scene.type === 'ending' ? (
          <StoryPlace story={story} scene={scene} quiet>
            <EndingView key={scene.id} story={story} scene={scene} quiet />
          </StoryPlace>
        ) : activity ? (
          <GameOnStage key={`${scene.id} ${activity.id} ${activity.version} ${lang}`} activity={activity} onNext={scene.next ? goOn : undefined} />
        ) : (
          <div className="ed-almost">
            <CharacterView id="zero" expression="thinking" />
            <Gone />
          </div>
        )}
      </LocaleProvider>
    </div>
  );
}

function Gone() {
  const { t } = useLocale();
  return (
    <div>
      <h3>{t(S.gone)}</h3>
      <p>{t(S.goneText)}</p>
    </div>
  );
}

function GameOnStage({ activity, onNext }: { activity: Activity; onNext?(): void }) {
  const library = useLibrary();
  const { lang, t } = useLocale();
  const { playerSettings, companion = 'zero' } = useStudio();
  const calm = useReducedMotion();
  const [round, setRound] = useState(1);
  const [muted, setMuted] = useState(false);
  return (
    <Player
      key={round}
      quiet
      seed={round}
      activity={activity}
      library={library}
      lang={lang}
      difficulty={activity.difficulty}
      companion={companion}
      settings={{ tapMode: false, showWords: true, speed: 1, ...playerSettings, reducedMotion: playerSettings?.reducedMotion ?? calm }}
      muted={muted}
      onMuted={setMuted}
      onFinish={() => {}}
      onExit={() => {}}
      outro={
        <div className="ed-over">
          <p>{t(S.gameOver)}</p>
          {onNext ? (
            <ToyButton color="leaf" icon="forward" onClick={onNext}>
              {t(S.goOn)}
            </ToyButton>
          ) : (
            <ToyButton color="leaf" icon="restart" onClick={() => setRound(round + 1)}>
              {t(E.playAgain)}
            </ToyButton>
          )}
        </div>
      }
    />
  );
}

/** The story on the whole screen, from any scene on, exactly as children get it. Nothing is kept. */
export function TryStory({ startAt, onClose }: { startAt: string | null; onClose(): void }) {
  const { story, lang, activityOf } = useStory();
  const library = useLibrary();
  const { t } = useLocale();
  return (
    <TryFrame label={t(story.title) || t(S.untitled)} onClose={onClose}>
      {(way) => (
        <StoryPlayer
          story={story}
          library={library}
          lang={lang}
          startAt={startAt}
          activity={activityOf}
          game={(activity, done) => <Player activity={activity} library={library} lang={lang} difficulty={activity.difficulty} {...way} onFinish={done} onExit={onClose} />}
          onEnd={async ({ rewardId }) => {
            const present = library.catalog.rewards.find(({ id }) => id === rewardId);
            return present ? [{ ...present, picture: <PresentPicture reward={present} /> }] : [];
          }}
          onLeave={onClose}
          back={t(E.leaveTry)}
          companion={way.companion}
          reducedMotion={way.settings.reducedMotion}
        />
      )}
    </TryFrame>
  );
}
