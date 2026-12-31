import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Mascot } from '@zero1/art';
import type { ContentError, InstalledPack } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { ActivityCover, LessonCover, StoryCover } from '@zero1/player';
import { useApp, useContent, useSettings, useSignal } from '@zero1/runtime';
import { formatBytes, RoundButton, ToyButton, useToast } from '@zero1/ui';
import { explainFileError } from './importing.ts';
import { useGo } from './navigation.ts';
import { brings, useNews, wayTo, type Thing } from './news.ts';
import { hasRoomForNews, isCalm, paths } from './paths.ts';
import { K, NEW_PICTURES, S } from './strings.ts';
import './news.css';

const pictures = (packs: readonly InstalledPack[]) => new Set(packs.flatMap(({ manifest }) => manifest.resources.map(({ id }) => id)));

/**
 * New games and packs, shown at the edge of calm screens only. Nobody is interrupted
 * in a game, and "later" is always fine.
 */
export function News() {
  const app = useApp();
  const { t, tn, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const { pathname } = useLocation();
  const { offer, job, error, installed } = useContent();
  const appUpdate = useSignal(app.platform.appUpdate);
  const isAutomatic = useSettings((settings) => settings.contentUpdates === 'automatic');
  const { things, packs, told } = useNews();
  /** The release whose update somebody does not want now. It is offered again at the next start. */
  const [postponed, setPostponed] = useState<number | null>(null);
  const [appLater, setAppLater] = useState(false);
  const [restarting, setRestarting] = useState(false);

  // Says how a running download ended, as soon as nobody is in the middle of a game. A failed look for
  // news disturbs nobody, and neither does stopping one on purpose.
  const isLoading = job?.status === 'downloading';
  const before = useRef<InstalledPack[] | null>(null);
  const [ended, setEnded] = useState<{ before: InstalledPack[]; error: ContentError | null } | null>(null);
  useEffect(() => {
    if (isLoading) {
      before.current ??= installed;
      return;
    }
    if (before.current && !job && installed !== before.current) setEnded({ before: before.current, error: null });
    else if (before.current && error && !['offline', 'cancelled', 'rolled-back'].includes(error.code)) setEnded({ before: before.current, error });
    before.current = null;
  }, [isLoading, job, error, installed]);
  const isQuietMoment = isCalm(pathname);
  useEffect(() => {
    if (!ended || !isQuietMoment) return;
    setEnded(null);
    if (ended.error) {
      const isKnown = ['untrusted', 'incompatible', 'storage-full'].includes(ended.error.code);
      toast.warning(t(S.downloadFailed), { message: t(isKnown ? explainFileError(ended.error) : S.downloadFailedText) });
      return;
    }
    const had = pictures(ended.before);
    const more = [...pictures(installed)].filter((id) => !had.has(id)).length;
    if (installed.length > ended.before.length) toast.success(t(K.arrived));
    // New games have a card of their own, which leads to them.
    else if (things.length > 0) return;
    else if (more > 0) toast.success(t(K.arrived), { message: tn(NEW_PICTURES, more) });
    // Somebody has asked for it. What only corrects a word and comes by itself is not worth a message.
    else if (!isAutomatic) toast.success(t(K.upToDate));
  }, [ended, isQuietMoment]);

  if (!hasRoomForNews(pathname)) return null;

  if (appUpdate && !appLater) {
    return (
      <aside className="news" aria-label={t(K.appReady)}>
        <Mascot who="one" expression="explaining" className="news-friend" />
        <div className="news-body">
          <p className="news-title">{t(K.appReady)}</p>
          <div className="news-actions">
            <ToyButton
              color="blue"
              loading={restarting}
              onClick={() => {
                setRestarting(true);
                appUpdate.install().catch(() => setRestarting(false));
              }}
            >
              {t(K.restart)}
            </ToyButton>
            <ToyButton color="white" onClick={() => setAppLater(true)}>
              {t(K.later)}
            </ToyButton>
          </div>
        </div>
      </aside>
    );
  }

  if (isLoading) {
    const share = job.totalBytes > 0 ? job.doneBytes / job.totalBytes : 0;
    return (
      <aside className="news news-small" role="status">
        <p>{t(K.onTheWay)}</p>
        <div className="news-bar">
          <span style={{ transform: `scaleX(${share})` }} />
        </div>
      </aside>
    );
  }

  if (job) return null;
  const updates = offer && postponed !== offer.release ? offer.updates.filter((pack) => pack.compatible) : [];
  if (offer && updates.length > 0) {
    const bytes = updates.reduce((sum, pack) => sum + pack.downloadBytes, 0);
    const title = t(updates.some((pack) => brings(pack, installed)) ? K.newAdventures : K.updateReady);
    const later = () => setPostponed(offer.release);
    return (
      <aside className="news" aria-label={title}>
        <Mascot who="zero" expression="waving" className="news-friend" />
        <div className="news-body">
          <p className="news-title">{title}</p>
          {t(offer.title) && <p className="news-text">{t(offer.title)}</p>}
          <div className="news-actions">
            <ToyButton
              color="leaf"
              icon="download"
              onClick={() => {
                later();
                app.content.install(updates.map((pack) => pack.summary.id)).catch(() => {});
              }}
            >
              {t(K.downloadNow)} {bytes > 0 && <span className="news-size">{formatBytes(bytes, lang)}</span>}
            </ToyButton>
            <ToyButton color="white" onClick={later}>
              {t(K.later)}
            </ToyButton>
          </div>
        </div>
        <RoundButton icon="close" label={t(K.later)} color="white" className="news-close" onClick={later} />
      </aside>
    );
  }

  if (things.length + packs.length === 0) return null;
  const open = (to: string, origin: Element) => {
    told();
    void go(to, { origin });
  };
  const { worlds } = app.library.catalog;
  const isOpen = (worldId: string) => worlds.some(({ id, enabled }) => id === worldId && enabled);
  const [first] = things;
  const world = things.length === 1 && first.kind !== 'lesson' ? worlds.find(({ id }) => id === first.item.worldId) : undefined;
  const names = [...things.map(({ item }) => t(item.title)), ...packs.map(({ summary }) => t(summary.name))];
  const title = t(things.length > 0 ? K.arrived : K.newAdventures);
  return (
    <aside className="news" aria-label={title}>
      <Mascot who="zero" expression="waving" className="news-friend" />
      <div className="news-body">
        <p className="news-title">{title}</p>
        {/* Whoever cannot read sees what is new, and touches it. */}
        {things.length > 0 && (
          <ul className="news-things">
            {things.slice(0, 3).map((thing) => (
              <li key={thing.item.id}>
                <button type="button" aria-label={t(thing.item.title)} onClick={(event) => open(wayTo([thing], isOpen), event.currentTarget)}>
                  <Cover thing={thing} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="news-text">
          {names.slice(0, 3).join(' · ')}
          {names.length > 3 && ' …'}
          {world && <span className="news-world">{t(world.name)}</span>}
        </p>
        <div className="news-actions">
          <ToyButton
            color="leaf"
            icon={things.length === 1 ? 'play' : things.length > 0 ? 'star' : 'packs'}
            onClick={(event) => open(things.length > 0 ? wayTo(things, isOpen) : packs.length === 1 ? paths.pack(packs[0].summary.id) : paths.packs, event.currentTarget)}
          >
            {t(things.length === 1 ? K.playNew : K.seeNew)}
          </ToyButton>
          <ToyButton color="white" onClick={told}>
            {t(K.later)}
          </ToyButton>
        </div>
      </div>
      <RoundButton icon="close" label={t(K.later)} color="white" className="news-close" onClick={told} />
    </aside>
  );
}

function Cover({ thing }: { thing: Thing }) {
  const { library } = useApp();
  if (thing.kind === 'story') return <StoryCover story={thing.item} plain />;
  if (thing.kind === 'game') return <ActivityCover activity={thing.item} plain />;
  return <LessonCover lesson={thing.item} activities={thing.item.steps.flatMap(({ activityId }) => library.activity(activityId) ?? [])} plain />;
}
