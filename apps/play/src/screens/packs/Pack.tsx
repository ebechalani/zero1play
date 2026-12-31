import type { CSSProperties } from 'react';
import { useParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { ContentError, CORE_PACK_ID, LANG_INFO, type InstalledPack } from '@zero1/core';
import { useLocale, YEARS_FROM } from '@zero1/i18n';
import { useApp, useContent, usePlayLang, useProgress } from '@zero1/runtime';
import { Badge, Button, EmptyState, formatBytes, ToyButton, useToast } from '@zero1/ui';
import { explainFileError } from '../../app/importing.ts';
import { useGo } from '../../app/navigation.ts';
import { paths } from '../../app/paths.ts';
import { useMusic } from '../../app/sound.ts';
import { ActivityCards, LessonCard, StoryCard } from '../../parts/ActivityCards.tsx';
import { packActivities, pathOf, useLibraryContent, useReadyLessons } from '../../parts/activities.ts';
import { usePlayer } from '../../parts/players.ts';
import { ScreenHead } from '../../parts/ScreenHead.tsx';
import { shareOf } from './DownloadBar.tsx';
import { PackBox } from './PackBox.tsx';
import { findPack, type ShelfPack } from './shelf.ts';
import { GAMES, K, S } from './strings.ts';
import './packs.css';

/** One box, taken from the shelf: what is inside, and everything one can do with it. */
export function Screen() {
  const { packId = '' } = useParams();
  const { t } = useLocale();
  const go = useGo();
  usePlayer();
  useMusic('home');
  const state = useContent();
  const pack = findPack(state, packId);
  const back = (origin?: Element) => void go(paths.packs, { origin, direction: 'out' });
  if (!pack) {
    return (
      <main className="packs">
        <ScreenHead onBack={back} />
        <EmptyState
          illustration={<Mascot who="zero" expression="thinking" />}
          title={t(K.gone)}
          text={t(S.goneText)}
          action={<Button onClick={(event) => back(event.currentTarget)}>{t(K.title)}</Button>}
        />
      </main>
    );
  }
  return (
    <main className="packs" style={{ '--pack': pack.summary.color } as CSSProperties}>
      <ScreenHead onBack={back} />
      <div className="pack-page">
        <div className="pack-stand">
          <PackBox pack={pack} progress={state.job?.packIds.includes(pack.id) ? shareOf(state.job) : undefined} />
        </div>
        <About pack={pack} />
        {pack.installed && pack.id !== CORE_PACK_ID && <Content pack={pack.installed} />}
      </div>
    </main>
  );
}

function About({ pack }: { pack: ShelfPack }) {
  const { t, tn, n, lang } = useLocale();
  const go = useGo();
  const { summary, installed, offered, state } = pack;
  const news = useContent().offer;
  const [from, to] = summary.ageRange;
  return (
    <section className="pack-about">
      <h1>{t(summary.name)}</h1>
      <p className="pack-text">{t(summary.description)}</p>
      <div className="pack-badges">
        <Badge icon="play">{tn(GAMES, summary.counts.activities)}</Badge>
        <Badge icon="profile">{tn(YEARS_FROM, to, { from: n(from) })}</Badge>
        {summary.languages.map((id) => (
          <Badge key={id} icon="language">
            {LANG_INFO[id].nativeName}
          </Badge>
        ))}
        <Badge icon="storage">{formatBytes(summary.bytes, lang)}</Badge>
        {summary.season && !installed && <Badge icon="calendar">{t(S.season)}</Badge>}
      </div>
      {state === 'update' && offered && news && t(news.notes) && (
        <div className="pack-note">
          <h2>{t(S.whatIsNew)}</h2>
          <p>{t(news.notes)}</p>
        </div>
      )}
      {(state === 'too-new' || (offered && !offered.compatible)) && <p className="pack-note">{t(S.tooNew)}</p>}
      {pack.takenBack && <p className="pack-note">{t(S.takenBack)}</p>}
      <Actions pack={pack} />
      {installed && pack.id !== CORE_PACK_ID && (
        <Button variant="quiet" icon="settings" className="pack-manage" onClick={(event) => void go(`${paths.grownUps}?part=content`, { origin: event })}>
          {t(S.manage)}
        </Button>
      )}
    </section>
  );
}

function Actions({ pack }: { pack: ShelfPack }) {
  const app = useApp();
  const { t, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const { id, state, installed, offered } = pack;

  const install = async () => {
    try {
      await app.content.install([id]);
    } catch (error) {
      // Damage and a full device are reported where all downloads are. Being offline is only worth a word when somebody has just asked.
      if (error instanceof ContentError && error.code === 'offline') toast.info(t(S.noConnection), { message: t(S.notReachedText) });
      else if (!(error instanceof ContentError)) toast.error(t(S.noConnection), { message: t(explainFileError(error)) });
    }
  };
  const lesson = installed?.manifest.sequences[0];
  const story = installed?.manifest.missions.find(({ status }) => status === 'published');
  const play = (origin: Element) => {
    if (id === CORE_PACK_ID) return void go(paths.worlds, { origin });
    if (lesson) return void go(paths.lesson(lesson.id, paths.pack(id)), { origin });
    if (story) return void go(paths.story(story.id, paths.pack(id)), { origin });
    const first = installed?.manifest.activities[0];
    if (first) void go(paths.play(first.id, paths.pack(id)), { origin });
  };
  // Sometimes every file is here already, because another pack has brought it.
  const size = offered !== null && offered.downloadBytes > 0 && <span className="pack-size">{formatBytes(offered.downloadBytes, lang)}</span>;
  return (
    <div className="pack-actions">
      {installed && (
        <ToyButton size="xl" color="leaf" icon="play" onClick={(event) => play(event.currentTarget)}>
          {t(lesson ? K.playAll : K.play)}
        </ToyButton>
      )}
      {(state === 'new' || state === 'update') && (
        <ToyButton size={installed ? 'lg' : 'xl'} color={installed ? 'turquoise' : 'leaf'} icon={installed ? 'update' : 'download'} onClick={() => void install()}>
          {t(installed ? K.update : K.download)} {size}
        </ToyButton>
      )}
      {state === 'loading' && (
        <ToyButton size="lg" color="white" icon="pause" onClick={() => void app.content.pause()}>
          {t(K.pause)}
        </ToyButton>
      )}
      {state === 'paused' && (
        <>
          <ToyButton size="lg" color="leaf" icon="play" onClick={() => void app.content.resume().catch(() => {})}>
            {t(K.goOn)}
          </ToyButton>
          <ToyButton size="lg" color="white" icon="close" onClick={() => void app.content.cancel()}>
            {t(K.cancel)}
          </ToyButton>
        </>
      )}
    </div>
  );
}

function Content({ pack: { id: packId, manifest } }: { pack: InstalledPack }) {
  const library = useLibraryContent();
  const lang = usePlayLang();
  const attempts = useProgress((state) => state.attempts);
  const stops = pathOf(packActivities(library, packId, lang), attempts);
  const from = paths.pack(packId);
  const lessons = useReadyLessons().filter(({ lesson }) => manifest.sequences.some(({ id }) => id === lesson.id));
  const stories = library.missions().filter((story) => story.status === 'published' && manifest.missions.some(({ id }) => id === story.id));
  return (
    <ActivityCards className="pack-games" items={stops} from={from}>
      {stories.map((story) => (
        <StoryCard key={story.id} story={story} from={from} />
      ))}
      {/* The big button above plays the only lesson already. */}
      {lessons.length > 1 && lessons.map(({ lesson, activities }) => <LessonCard key={lesson.id} lesson={lesson} activities={activities} from={from} />)}
    </ActivityCards>
  );
}
