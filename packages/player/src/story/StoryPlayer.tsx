import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { sceneAfterGame, scoreSession, withSnapshots, type Activity, type EndingScene, type Lang, type Library, type Mission, type MissionScene, type PlayResult } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { RoundButton, ToyButton } from '@zero1/ui';
import { Completion, type EarnedReward } from '../Completion.tsx';
import { EffectsContext, EffectsLayer, useEffects } from '../effects/Effects.tsx';
import { useWorldColors } from '../scene.ts';
import { DONE } from '../texts.ts';
import { sceneFrom, storyLang } from './run.ts';
import { DialogueView, EndingView, StoryPlace } from './StoryStage.tsx';

export interface StoryPlayerProps {
  story: Mission;
  library: Library;
  /** The wanted language. The story's own is used when it does not have this one. */
  lang: Lang;
  /** Where somebody stopped the last time. */
  startAt?: string | null;
  /** The games of the story. */
  activity(id: string): Activity | undefined;
  /** Shows a game, and hears how it went. */
  game(activity: Activity, done: (result: PlayResult) => void): ReactNode;
  /** Told about every scene that begins, and null when the story is over. */
  onScene?(sceneId: string | null): void;
  /** Called when the story is over. Answers with the presents that wait for the child. */
  onEnd(ending: EndingScene): Promise<EarnedReward[]>;
  /** Told about every present that was unwrapped. */
  onOpen?(rewardId: string): void;
  /** The child leaves, before the end or after it. */
  onLeave(): void;
  /** Words for the way back after the end. */
  back: string;
  /** Who stands beside the presents. */
  companion: string;
  reducedMotion: boolean;
}

/** A story from its first scene to its end. What happens next can depend on how a game went. */
export function StoryPlayer({ library: shared, lang, ...rest }: StoryPlayerProps) {
  const { story } = rest;
  const library = useMemo(() => withSnapshots(shared, story.snapshots), [shared, story]);
  return (
    <LocaleProvider lang={storyLang(story, lang)}>
      <LibraryProvider library={library}>
        <Run {...rest} />
      </LibraryProvider>
    </LocaleProvider>
  );
}

/** Where a way leads nowhere, the story is over all the same. */
const PLAIN_END: EndingScene = { id: 'the-end', type: 'ending', backgroundId: null, propId: null, text: {}, voice: {}, rewardId: null };

function Run({ story, startAt, activity: activityOf, game, onScene, onEnd, onOpen, onLeave, back, companion, reducedMotion }: Omit<StoryPlayerProps, 'library' | 'lang'>) {
  const find = (id: string | null, from?: MissionScene): MissionScene => {
    const here = from && 'backgroundId' in from ? from.backgroundId : null;
    return sceneFrom(story, id, (activityId) => activityOf(activityId) !== undefined) ?? { ...PLAIN_END, backgroundId: here };
  };
  // A scene that comes a second time starts from its beginning: every visit has its own number.
  const [{ scene, visit }, setPlace] = useState(() => {
    const isKnown = story.scenes.some(({ id }) => id === startAt);
    return { scene: find(isKnown ? startAt! : story.startId), visit: 0 };
  });
  const hardTimes = useRef(new Map<string, number>());

  const goTo = (id: string | null) => {
    const next = find(id, scene);
    setPlace({ scene: next, visit: visit + 1 });
    onScene?.(next.type === 'ending' ? null : next.id);
  };
  const again = () => {
    hardTimes.current.clear();
    goTo(story.startId);
  };

  if (scene.type === 'activity') {
    const activity = activityOf(scene.activityId)!;
    const done = (result: PlayResult) => {
      const wasHard = scoreSession(result, activity.rules).accuracy < activity.rules.passAccuracy;
      const before = hardTimes.current.get(scene.id) ?? 0;
      if (wasHard) hardTimes.current.set(scene.id, before + 1);
      goTo(sceneAfterGame(scene, wasHard, before));
    };
    return <Fragment key={visit}>{game(activity, done)}</Fragment>;
  }
  if (scene.type === 'dialogue') {
    return (
      <StoryPlace story={story} scene={scene}>
        <Dialogue key={visit} scene={scene} onLeave={onLeave} onDone={() => goTo(scene.next)} />
      </StoryPlace>
    );
  }
  return <TheEnd key={visit} {...{ story, scene, onEnd, onOpen, onLeave, back, companion, reducedMotion }} onAgain={again} />;
}

function Dialogue({ scene, onLeave, onDone }: { scene: Extract<MissionScene, { type: 'dialogue' }>; onLeave(): void; onDone(): void }) {
  const [index, setIndex] = useState(0);
  return <DialogueView scene={scene} index={index} onLeave={onLeave} onNext={() => (index + 1 < scene.lines.length ? setIndex(index + 1) : onDone())} />;
}

type TheEndProps = Pick<StoryPlayerProps, 'story' | 'onEnd' | 'onOpen' | 'onLeave' | 'back' | 'companion' | 'reducedMotion'> & { scene: EndingScene; onAgain(): void };

/** The celebration first, then the presents, then what to do next. */
function TheEnd({ story, scene, onEnd, onOpen, onLeave, onAgain, back, companion, reducedMotion }: TheEndProps) {
  const { t } = useLocale();
  const { effects, layer } = useEffects(!reducedMotion, useWorldColors(story.worldId));
  const [presents, setPresents] = useState<EarnedReward[]>();
  const [unwraps, setUnwraps] = useState(false);
  useEffect(() => {
    let gone = false;
    onEnd(scene).then(
      (found) => !gone && setPresents(found),
      (error: unknown) => {
        // The story was wonderful all the same.
        console.error('The end of the story could not be saved.', error);
        if (!gone) setPresents([]);
      },
    );
    return () => {
      gone = true;
    };
    // Once, when the story is over.
  }, []);
  return (
    <StoryPlace story={story} scene={scene} over={unwraps}>
      <EffectsContext value={effects}>
        {unwraps && presents ? (
          <section className="zp-outro">
            <Completion presentsOnly stars={null} character={companion} rewards={presents} onOpen={onOpen} onBack={onLeave} onAgain={onAgain} back={back} />
          </section>
        ) : (
          <EndingView story={story} scene={scene}>
            {presents?.length === 0 ? (
              <>
                <ToyButton size="xl" color="leaf" icon="back" autoFocus onClick={onLeave}>
                  {back}
                </ToyButton>
                <RoundButton icon="restart" size="lg" color="turquoise" label={t(DONE.again)} onClick={onAgain} />
              </>
            ) : (
              <ToyButton size="xl" color="purple" icon="gift" loading={!presents} onClick={() => setUnwraps(true)}>
                {t(DONE.present)}
              </ToyButton>
            )}
          </EndingView>
        )}
      </EffectsContext>
      <EffectsLayer ref={layer} />
    </StoryPlace>
  );
}
