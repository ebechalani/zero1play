// The games that Zero1 ships, with their real pictures, as children meet them.
//   demo=player/games&name=Covers&kind=memory        the cards of all activities of one kind, big and small
//   demo=player/games&name=Play&activity=device-pairs&level=2&seed=7
//   …&album                                          keeps what is painted, and ends like the real app
//   demo=player/games&name=Kept&count=3&stars=2       the end of a painting game
import { useState } from 'react';
import { AudioProvider } from '@zero1/audio';
import { zCatalog, type Activity, type Difficulty, type FileRef, type Lang, type Resource } from '@zero1/core';
import { CATALOG } from '@zero1/content/catalog/index.ts';
import { starterItems } from '@zero1/content/seed.ts';
import { LibraryProvider, useReducedMotion } from '@zero1/engine-sdk';
import { createDemoLibrary, demoFile } from '@zero1/engine-sdk/harness.ts';
import { ENGINES } from '@zero1/engines/logic.ts';
import { LocaleProvider, useLocale } from '@zero1/i18n';
import { ActivityCover } from './ActivityCover.tsx';
import { Completion, KeptContext } from './Completion.tsx';
import { Player } from './Player.tsx';

/** Any picture that the build could have made. */
class ArtFiles extends Map<string, FileRef> {
  override get(name: string) {
    return name.startsWith('sounds/') ? undefined : demoFile(`/art/${name}.svg`);
  }
}
const items = starterItems({ files: new ArtFiles(), engines: ENGINES, now: '2026-01-01T00:00:00.000Z', onProblem: (error) => console.warn('Left out:', error) });
const of = <T,>(kind: string) => items.filter((item) => item.kind === kind).map((item) => item.data as T);
const activities = of<Activity>('activity');
const library = createDemoLibrary(of<Resource>('resource'), { catalog: zCatalog.parse(CATALOG), activities });

const query = new URLSearchParams(location.search);
const lang = (query.get('lang') ?? 'en') as Lang;

const Card = ({ activity, width }: { activity: Activity; width: number }) => {
  const { t } = useLocale();
  return (
    <figure style={{ width }}>
      <span className="block aspect-[3/2] overflow-hidden rounded-3xl shadow-soft">
        <ActivityCover activity={activity} className="h-full w-full" />
      </span>
      <figcaption className="mt-2 font-display text-lg">{t(activity.title)}</figcaption>
    </figure>
  );
};

export function Covers() {
  const shown = activities.filter(({ engine }) => !query.has('kind') || engine.id === query.get('kind'));
  return (
    <LocaleProvider lang={lang}>
      <LibraryProvider library={library}>
        <main className="flex flex-wrap items-end gap-6 p-6">
          {[320, 160].flatMap((width) => shown.map((activity) => <Card key={`${activity.id}${width}`} activity={activity} width={width} />))}
        </main>
      </LibraryProvider>
    </LocaleProvider>
  );
}

const End = () => <Completion stars={query.has('stars') ? Number(query.get('stars')) : null} rewards={[]} onAgain={() => {}} onBack={() => {}} back="Back to the path" next={{ title: { en: 'Next' }, onPlay: () => {} }} />;

/** The end of a painting game, with drawings in the place of what a child has painted. */
export function Kept() {
  const colors = ['#ffd98a', '#93b8ff', '#ffb3a9', '#b7e77b', '#cdb8ff'];
  const pictures = colors.slice(0, Number(query.get('count') ?? 1)).map((color, index) => {
    const [width, height] = index % 2 ? [600, 700] : [900, 600];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><path d="M0 0H900V900H0Z" fill="${color}"/><circle cx="300" cy="260" r="150" fill="#fff"/></svg>`;
    return { bytes: new TextEncoder().encode(svg), mime: 'image/svg+xml' as const, width, height };
  });
  return (
    <LocaleProvider lang={lang}>
      <LibraryProvider library={library}>
        <AudioProvider>
          <div className="zp h-dvh w-dvw" data-over>
            <section className="zp-outro">
              <KeptContext value={pictures}>
                <End />
              </KeptContext>
            </section>
          </div>
        </AudioProvider>
      </LibraryProvider>
    </LocaleProvider>
  );
}

export function Play() {
  const [muted, setMuted] = useState(false);
  const [over, setOver] = useState('');
  const reducedMotion = useReducedMotion();
  const activity = activities.find(({ id }) => id === query.get('activity'));
  if (!activity) return <p className="p-6">No activity has this id.</p>;
  const hasAlbum = query.has('album');
  if (over && !hasAlbum) return <pre className="p-6">{over}</pre>;
  return (
    <AudioProvider>
      <div className="h-dvh w-dvw">
        <Player
          activity={activity}
          library={library}
          lang={lang}
          difficulty={(Number(query.get('level')) || activity.difficulty) as Difficulty}
          companion="zero"
          settings={{ tapMode: query.has('tap'), showWords: query.has('words'), reducedMotion, speed: 1 }}
          muted={muted}
          onMuted={setMuted}
          seed={Number(query.get('seed')) || undefined}
          onFinish={(result) => setOver(JSON.stringify(result, null, 2))}
          onExit={() => setOver('left')}
          onKeep={hasAlbum ? async () => true : undefined}
          outro={over && hasAlbum && <End />}
        />
      </div>
    </AudioProvider>
  );
}
