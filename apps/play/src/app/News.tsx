import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Mascot } from '@zero1/art';
import type { ContentError, InstalledPack } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { useApp, useContent, useSignal } from '@zero1/runtime';
import { formatBytes, RoundButton, ToyButton, useToast } from '@zero1/ui';
import { explainFileError } from './importing.ts';
import { useGo } from './navigation.ts';
import { isCalm, paths } from './paths.ts';
import { K, S } from './strings.ts';
import './news.css';

const SEEN_KEY = 'news-seen';

/**
 * "New adventures are available!", shown at the edge of calm screens only. Nobody
 * is interrupted in a game, and "later" is always fine.
 */
export function News() {
  const app = useApp();
  const { t, lang } = useLocale();
  const go = useGo();
  const toast = useToast();
  const { pathname } = useLocation();
  const { offer, job, error, installed, release } = useContent();
  const appUpdate = useSignal(app.platform.appUpdate);
  const [seen, setSeen] = useState<number | null>(null);
  const [appLater, setAppLater] = useState(false);
  const [restarting, setRestarting] = useState(false);

  // New packs are announced once per release. The first look at the library is not news.
  useEffect(() => void app.storage.kv.get<number>(SEEN_KEY).then((number) => setSeen(number ?? release)), [app]);
  const remember = (number: number) => {
    setSeen(number);
    void app.storage.kv.set(SEEN_KEY, number);
  };

  // Says how a running download ended, as soon as nobody is in the middle of a game. A failed look for
  // news disturbs nobody, and neither does stopping one on purpose.
  const isLoading = job?.status === 'downloading';
  const before = useRef<InstalledPack[] | null>(null);
  const [ended, setEnded] = useState<{ error: ContentError | null } | null>(null);
  useEffect(() => {
    if (isLoading) {
      before.current ??= installed;
      return;
    }
    if (before.current && !job && installed !== before.current) setEnded({ error: null });
    else if (before.current && error && !['offline', 'cancelled', 'rolled-back'].includes(error.code)) setEnded({ error });
    before.current = null;
  }, [isLoading, job, error, installed]);
  const isQuietMoment = isCalm(pathname);
  const updates = offer?.updates.filter((pack) => pack.compatible) ?? [];
  const hasNews = offer !== null && !job && seen !== null && offer.release > seen && updates.length + offer.available.length > 0;
  // One message at a time: when there is more to see, the same balloon tells that something has arrived.
  const [hasArrived, setHasArrived] = useState(false);
  useEffect(() => {
    if (!ended || !isQuietMoment) return;
    setEnded(null);
    if (!ended.error) return hasNews ? setHasArrived(true) : void toast.success(t(K.arrived));
    const isKnown = ['untrusted', 'incompatible', 'storage-full'].includes(ended.error.code);
    toast.warning(t(S.downloadFailed), { message: t(isKnown ? explainFileError(ended.error) : S.downloadFailedText) });
  }, [ended, isQuietMoment]);

  if (!isQuietMoment) return null;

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

  if (!hasNews) return null;
  const bytes = updates.reduce((sum, pack) => sum + pack.downloadBytes, 0);
  const title = t(hasArrived && updates.length === 0 ? K.arrived : K.newAdventures);
  return (
    <aside className="news" aria-label={title}>
      <Mascot who="zero" expression="waving" className="news-friend" />
      <div className="news-body">
        <p className="news-title">{title}</p>
        {t(offer.title) && <p className="news-text">{t(offer.title)}</p>}
        <div className="news-actions">
          {updates.length > 0 ? (
            <ToyButton
              color="leaf"
              icon="download"
              onClick={() => {
                remember(offer.release);
                app.content.install(updates.map((pack) => pack.summary.id)).catch(() => {});
              }}
            >
              {t(K.downloadNow)} {bytes > 0 && <span className="news-size">{formatBytes(bytes, lang)}</span>}
            </ToyButton>
          ) : (
            <ToyButton
              color="leaf"
              icon="packs"
              onClick={(event) => {
                remember(offer.release);
                void go(paths.packs, { origin: event });
              }}
            >
              {t(K.seePacks)}
            </ToyButton>
          )}
          {/* Not remembered on purpose: updates are offered again at the next start. */}
          <ToyButton color="white" onClick={() => setSeen(offer.release)}>
            {t(K.later)}
          </ToyButton>
        </div>
      </div>
      <RoundButton icon="close" label={t(K.later)} color="white" className="news-close" onClick={() => setSeen(offer.release)} />
    </aside>
  );
}
