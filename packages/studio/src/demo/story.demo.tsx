import { useMemo, useState, type ReactNode } from 'react';
import { duplicateStory, newStory, type DialogueScene, type LocalizedText, type Mission } from '@zero1/core';
import { LibraryProvider } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { DialogueView, EndingView, Player, StoryCover, StoryPlace, StoryPlayer } from '@zero1/player';
import { RewardArt } from '@zero1/art';
import { Button } from '@zero1/ui';
import { StoryEditor } from '../story/StoryEditor.tsx';
import { contentLibrary, NOW } from './content.ts';
import { StudioDemo } from './world.tsx';

const params = new URLSearchParams(location.search);
const LONG: LocalizedText = {
  en: 'Look at all these animals! They have lost their way in the big forest, and now they need somebody clever who shows each of them the way back to its own warm and cosy home.',
  fr: 'Regarde tous ces animaux ! Ils se sont perdus dans la grande forêt, et maintenant ils ont besoin de quelqu’un de malin qui montre à chacun le chemin de sa maison bien chaude.',
  ar: 'اُنْظُرُوا إِلَى كُلِّ هٰذِهِ الْحَيَوَانَاتِ! لَقَدْ ضَاعَتْ فِي الْغَابَةِ الْكَبِيرَةِ، وَهِيَ تَحْتَاجُ الْآنَ إِلَى مَنْ يَدُلُّ كُلَّ وَاحِدٍ مِنْهَا عَلَى طَرِيقِ بَيْتِهِ الدَّافِئِ.',
};
const line = (speaker: string, text: LocalizedText, expression = 'explaining') => ({ speaker, text, expression, voice: {} });
const FOREST: DialogueScene = { id: 'forest', type: 'dialogue', backgroundId: 'bg-forest', propId: 'cow', next: null, lines: [line('zero', LONG), line('one', LONG, 'thinking'), line('zero', { en: 'Shall we help?', fr: 'On les aide ?', ar: 'هَلْ نُسَاعِدُهَا؟' }, 'happy')] };

const Whole = ({ children }: { children: ReactNode }) => <div style={{ height: '100dvh' }}>{children}</div>;
const rocket = () => contentLibrary().missions()[0];

function Scene({ scene, story }: { scene: Mission['scenes'][number]; story: Mission }) {
  const [index, setIndex] = useState(Number(params.get('line') ?? 0));
  if (scene.type === 'activity') return null;
  return (
    <StoryPlace story={story} scene={scene}>
      {scene.type === 'dialogue' ? <DialogueView scene={scene} index={index} onLeave={() => {}} onNext={() => setIndex((index + 1) % scene.lines.length)} /> : <EndingView story={story} scene={scene} />}
    </StoryPlace>
  );
}

export const Talk = () => <StudioDemo><Whole><Scene story={rocket()} scene={rocket().scenes[0]} /></Whole></StudioDemo>;
export const LongTalk = () => <StudioDemo><Whole><Scene story={{ ...rocket(), worldId: null }} scene={FOREST} /></Whole></StudioDemo>;
export const TheEnd = () => <StudioDemo><Whole><Scene story={rocket()} scene={rocket().scenes.at(-1)!} /></Whole></StudioDemo>;

/** The whole story, with its games. Nothing is saved. */
export function Play() {
  const library = useMemo(contentLibrary, []);
  return (
    <StudioDemo library={library}>
      <Whole>
        <Told library={library} />
      </Whole>
    </StudioDemo>
  );
}
function Told({ library }: { library: ReturnType<typeof contentLibrary> }) {
  const { lang } = useLocale();
  const [run, setRun] = useState(0);
  const present = library.catalog.rewards.find(({ id }) => id === 'deco-rocket')!;
  return (
    <LibraryProvider library={library}>
      <StoryPlayer
        key={run}
        story={library.missions()[0]}
        library={library}
        lang={lang}
        startAt={params.get('at')}
        activity={(id) => library.activity(id)}
        game={(activity, done) => (
          <Player activity={activity} library={library} lang={lang} difficulty={1} companion="zero" settings={{ tapMode: false, showWords: true, speed: 1, reducedMotion: params.has('reduced') }} muted={false} onMuted={() => {}} onFinish={done} onExit={() => {}} />
        )}
        onScene={(id) => console.info('scene', id)}
        onEnd={async () => (params.has('nothing') ? [] : [{ ...present, picture: <RewardArt id={present.art!} /> }])}
        onLeave={() => setRun(run + 1)}
        back="Back to the path"
        companion="zero"
        reducedMotion={params.has('reduced')}
      />
    </LibraryProvider>
  );
}

export const Covers = () => (
  <StudioDemo>
    <div style={{ display: 'flex', gap: 24, padding: 24 }}>
      {[320, 200, 120].map((width) => (
        <div key={width} style={{ width }}>
          <StoryCover story={rocket()} className="aspect-video rounded-3xl" />
        </div>
      ))}
    </div>
  </StudioDemo>
);

/** Writing a story: `Write` changes a copy of the spaceship story, `New` begins with nothing. */
function Editor({ story, library }: { story: Mission; library: ReturnType<typeof contentLibrary> }) {
  const [initial] = useState(story);
  const groups = useMemo(() => [{ id: 'worlds', label: 'From the worlds', activities: library.activities() }], [library]);
  return (
    <StudioDemo library={library}>
      <Whole>
        <StoryEditor
          story={initial}
          groups={groups}
          onSave={async (saved) => console.info('saved', JSON.stringify(saved.scenes.map((scene) => [scene.type, scene.type === 'ending' ? null : scene.next])))}
          onBack={() => console.info('back')}
          actions={({ ready }) => (
            <Button variant="primary" icon="check" disabled={!ready}>
              Finish
            </Button>
          )}
          gameActions={(activity) => (
            <Button size="sm" icon="edit" onClick={() => console.info('edit', activity.id)}>
              Change this game
            </Button>
          )}
        />
      </Whole>
    </StudioDemo>
  );
}
export function Write() {
  const library = useMemo(contentLibrary, []);
  return <Editor library={library} story={duplicateStory(library.missions()[0], NOW)} />;
}
/** A story in the middle of the work: a way back, a way that ends nowhere, and an end that nobody reaches. */
export function Unfinished() {
  const library = useMemo(contentLibrary, []);
  const story = useMemo(() => {
    const copy = duplicateStory(library.missions()[0], NOW);
    const ways: Record<string, object> = { lights: { nextIfHard: 'energy' }, 'way-home': { next: null } };
    return { ...copy, scenes: copy.scenes.map((scene) => ({ ...scene, ...ways[scene.id] }) as (typeof copy.scenes)[number]) };
  }, [library]);
  return <Editor library={library} story={story} />;
}
export function New() {
  const library = useMemo(contentLibrary, []);
  return <Editor library={library} story={newStory({ createdAt: NOW })} />;
}
