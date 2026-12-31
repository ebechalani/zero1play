import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { Reward } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { StoryPlayer, type EarnedReward } from '@zero1/player';
import { useApp, usePlayLang } from '@zero1/runtime';
import { useGoBack } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { CLASSROOM, useLibraryContent, useStoryOf } from '../../parts/activities.ts';
import { usePlayer, usePlayerSettings } from '../../parts/players.ts';
import { RewardPicture } from '../../parts/RewardPicture.tsx';
import { rewardText, useOpened } from '../../parts/rewards.ts';
import { Missing } from './Missing.tsx';
import { PlayActivity } from './PlayActivity.tsx';
import { K } from './strings.ts';

/** A story that links several games, one of ours or a teacher's. What happens next can depend on how a game went. */
export function Screen() {
  const { missionId = '' } = useParams();
  const app = useApp();
  const { t } = useLocale();
  const library = useLibraryContent();
  const player = usePlayer();
  const lang = usePlayLang();
  const { reducedMotion } = usePlayerSettings();
  const opened = useOpened();
  const mission = useStoryOf(missionId);
  const isOwn = app.workshop.story(missionId) !== undefined;
  const goBack = useGoBack(isOwn ? paths.world(CLASSROOM) : mission?.worldId ? paths.world(mission.worldId) : paths.worlds);
  /** Undefined while we look up where the child stopped. */
  const [startAt, setStartAt] = useState<string | null>();
  /** What the games of the story have brought. The story does not stop for it, so it comes at the end. */
  const won = useRef<Reward[]>([]);

  const playerId = player?.id;
  const known = mission?.id;
  useEffect(() => {
    if (!playerId || !known) return;
    let gone = false;
    app.progress
      .storyScene(known)
      .catch(() => null)
      .then((saved) => !gone && setStartAt(saved ?? null));
    return () => {
      gone = true;
    };
  }, [app, known, playerId]);

  if (!mission) return <Missing onBack={goBack} />;
  if (!player || startAt === undefined) return null;

  const show = (reward: Reward): EarnedReward => ({ ...reward, description: rewardText(reward, app.profiles.active() ?? player), picture: <RewardPicture reward={reward} /> });
  return (
    <StoryPlayer
      key={`${player.id}:${mission.id}`}
      story={mission}
      library={library}
      lang={lang}
      startAt={startAt}
      activity={(id) => app.workshop.activity(id) ?? library.activity(id)}
      game={(activity, done) => (
        <PlayActivity
          activity={activity}
          back=""
          onBack={goBack}
          onDone={(result, rewards) => {
            won.current.push(...rewards);
            done(result);
          }}
        />
      )}
      onScene={(sceneId) => {
        app.progress.saveStoryScene(mission.id, sceneId).catch((error: unknown) => console.error('The story could not be kept for later.', error));
      }}
      onEnd={async (ending) => {
        const found = won.current;
        won.current = [];
        const earned = await app.progress.finishMission(mission.id, ending.rewardId).catch((error: unknown) => {
          console.error('The end of the story could not be saved.', error);
          return [];
        });
        return [...found, ...earned].map(show);
      }}
      onOpen={opened}
      onLeave={goBack}
      back={t(isOwn ? K.back : K.toPath)}
      companion={player.companion}
      reducedMotion={reducedMotion}
    />
  );
}
