// The games that Zero1 ships, with their real pictures, as children meet them.
//   demo=player/games&name=Covers&kind=memory        the cards of all activities of one kind, big and small
//   demo=player/games&name=Play&activity=device-pairs&level=2&seed=7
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

export function Play() {
  const [muted, setMuted] = useState(false);
  const [over, setOver] = useState('');
  const reducedMotion = useReducedMotion();
  const activity = activities.find(({ id }) => id === query.get('activity'));
  if (!activity) return <p className="p-6">No activity has this id.</p>;
  if (over) return <pre className="p-6">{over}</pre>;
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
        />
      </div>
    </AudioProvider>
  );
}
