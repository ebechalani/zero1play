import { useMemo } from 'react';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, LinkButton, Panel, Skeleton } from '@zero1/ui';
import { useStore } from 'zustand';
import { usePortal, useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { NoStarter, StarterOffer, StarterScene, useStarter, Welcome } from '../../starter/Starter.tsx';
import '../../starter/sky.css';
import '../library/library.css';
import { AddFilesButton, DropEverywhere } from '../library/upload/add.tsx';
import { countByPerson, isEmpty } from '../releases/changes.ts';
import { ItemRow } from '../releases/ItemRow.tsx';
import { playUrl } from '../releases/playUrl.ts';
import { ReleaseRing } from '../releases/ReleaseRing.tsx';
import { R, RP } from '../releases/strings.ts';
import { useFromTop } from '../releases/useFromTop.ts';
import { useNextRelease, type NextReleaseView } from '../releases/useNextRelease.ts';
import { shortWhenText, whenText } from '../releases/when.ts';
import { Numbers } from './Numbers.tsx';
import './overview.css';
import { O, OP } from './strings.ts';
import { UnfinishedList } from './UnfinishedList.tsx';

const NEWEST = 6;

function useGreeting() {
  const { t } = useLocale();
  const { user } = usePortal();
  const hour = new Date().getHours();
  return t(hour < 5 || hour >= 18 ? O.evening : hour < 12 ? O.morning : O.afternoon, { name: user.name });
}

/** Files that fall onto this page go into the library, like everywhere there. */
export function Screen() {
  return (
    <DropEverywhere>
      <Overview />
    </DropEverywhere>
  );
}

/** Where things stand, and what one probably wants to do now. */
function Overview() {
  useFromTop();
  const greeting = useGreeting();
  const starter = useStarter();
  const isLibraryEmpty = useStore(useWorkspace(), (state) => [...state.items.values()].every((ofKind) => ofKind.size === 0));
  const { view } = starter;
  const isMoving = view === 'moving';
  const next = useNextRelease(!isLibraryEmpty && !isMoving);

  if (isLibraryEmpty && !isMoving) {
    return (
      <div className="page">
        <header className="page-head">
          <h1>{greeting}</h1>
        </header>
        {starter.collection.length > 0 ? <Welcome starter={starter} /> : view === 'none' || starter.error !== null ? <NoStarter starter={starter} /> : <Skeleton lines={5} />}
      </div>
    );
  }
  return (
    <div className="page overview">
      {isMoving || view === 'interrupted' || view === 'ready' ? <StarterScene starter={starter} /> : <Hero greeting={greeting} next={next} />}
      {view === 'offer' && <StarterOffer starter={starter} />}
      <Numbers />
      {!isMoving && (
        <div className="item-columns">
          <div className="item-main">
            <UnfinishedList next={next} isCut={view === 'interrupted'} />
          </div>
          <div className="item-side">
            <Recent next={next} />
          </div>
        </div>
      )}
    </div>
  );
}

/** What the children have, and what comes next. */
function Hero({ greeting, next: { preview, count, error } }: { greeting: string; next: NextReleaseView }) {
  const { t, tn, n, lang } = useLocale();
  const workspace = useWorkspace();
  const current = useStore(workspace, (state) => state.releases.find((release) => release.current));
  const isAllOut = preview !== null && isEmpty(preview);
  const address = playUrl(workspace.backend);
  return (
    <section className="hero sky">
      <div className="hero-words">
        <h1>{greeting}</h1>
        <p>{!current ? t(O.nothingOut) : isAllOut ? t(O.allOut) : preview ? tn(OP.waiting, count, { number: n(preview.nextRelease) }) : '\u00A0'}</p>
        <div className="hero-actions">
          <AddFilesButton variant="primary" />
          <LinkButton variant="secondary" icon="activities" href="#/activities">
            {t(O.makeActivity)}
          </LinkButton>
          {current && address && (
            <LinkButton variant="secondary" icon="play" href={address} target="_blank" rel="noopener">
              {t(O.seeApp)}
            </LinkButton>
          )}
        </div>
      </div>
      <div className="hero-scene">
        <Mascot who="zero" expression={isAllOut ? 'happy' : 'waving'} />
        {current && (
          <a className="hero-stop" href="#/releases?part=earlier">
            <ReleaseRing state="live" number={current.release} />
            <span>
              <strong>{t(R.live)}</strong>
              <small>{whenText(current.publishedAt, lang)}</small>
            </span>
          </a>
        )}
        {!isAllOut && (preview || !error) && (
          <a className="hero-stop" href="#/releases">
            <ReleaseRing state="next" number={preview?.nextRelease ?? null} />
            <span>
              <strong>{t(R.comesNext)}</strong>
              <small>{preview ? tn(RP.changes, count) : '…'}</small>
            </span>
          </a>
        )}
        <Mascot who="one" expression={isAllOut ? 'happy' : 'explaining'} />
      </div>
    </section>
  );
}

/** What was done since the last release, and by whom. */
function Recent({ next: { preview, groups, count, error, isChecking, refresh } }: { next: NextReleaseView }) {
  const { t, n, lang } = useLocale();
  const current = useStore(useWorkspace(), (state) => state.releases.find((release) => release.current));
  const newest = useMemo(
    () =>
      groups
        .flatMap((group) => group.changes)
        .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
        .slice(0, NEWEST),
    [groups],
  );
  const people = useMemo(() => countByPerson(groups), [groups]);
  return (
    <Panel
      title={current ? t(O.since, { number: n(current.release) }) : t(O.sinceEver)}
      footer={count > 0 && <LinkButton size="sm" variant="quiet" href="#/releases">{t(O.allChanges)}</LinkButton>}
      className="recent"
    >
      {!preview && error ? (
        <div className="overview-failed">
          <p className="quiet">{t(explain(error))}</p>
          <Button size="sm" icon="refresh" loading={isChecking} onClick={() => void refresh()}>
            {t(S.tryAgain)}
          </Button>
        </div>
      ) : !preview ? (
        <Skeleton lines={4} />
      ) : count === 0 ? (
        <p className="quiet">{t(O.noChanges)}</p>
      ) : (
        <>
          <ul className="recent-people">
            {people.map(({ who, count: done }) => (
              <li key={who}>
                <i aria-hidden>{who.slice(0, 1).toLocaleUpperCase()}</i> <bdi>{who}</bdi> <b>{n(done)}</b>
              </li>
            ))}
          </ul>
          <ul className="change-rows">
            {newest.map(({ kind, id, type, item, was, who, at }) => (
              <li key={`${kind}:${id}`}>
                <ItemRow kind={kind} id={id} item={item} was={was} detail={[t(R[type]), who, at && shortWhenText(at, lang)]} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
