import { useMemo, useState, type ReactNode } from 'react';
import { Icon, Mascot } from '@zero1/art';
import type { LocalizedText, PublishedRelease } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, LinkButton, Panel, Skeleton, Spinner } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { Changes } from './ChangeList.tsx';
import { findLeftBehind, isEmpty } from './changes.ts';
import { LeftBehind } from './LeftBehind.tsx';
import { Line } from './Line.tsx';
import { PackChanges } from './PackChanges.tsx';
import { playUrl } from './playUrl.ts';
import { Problems } from './Problems.tsx';
import { PublishDialog } from './PublishDialog.tsx';
import { ReleaseRing } from './ReleaseRing.tsx';
import { ReleaseWords, useWords } from './ReleaseWords.tsx';
import { R, RP } from './strings.ts';
import { suggestWords, type Words } from './suggestions.ts';
import { TryOut } from './TryOut.tsx';
import type { NextReleaseView } from './useNextRelease.ts';
import { whenText } from './when.ts';

const NO_WORDS: Words = { title: {}, notes: {} };

export function NextRelease({ next: { preview, groups, count, troubles, isChecking, error, trial, refresh } }: { next: NextReleaseView }) {
  const { t, n } = useLocale();
  const workspace = useWorkspace();
  const state = useStore(workspace);
  const [isAsking, setIsAsking] = useState(false);
  const current = state.releases.find((release) => release.current);

  const leftBehind = useMemo(() => (preview ? findLeftBehind(preview, state) : null), [preview, state]);
  const suggestion = useMemo(() => (preview ? suggestWords(preview, groups) : NO_WORDS), [preview, groups]);
  const { words, isOwn, write } = useWords(preview?.nextRelease, suggestion);

  const address = playUrl(workspace.backend);
  const isBlocked = troubles.some((trouble) => trouble.level === 'error');
  const problems = (
    <>
      <Problems troubles={troubles} level="error" />
      <Problems troubles={troubles} level="warning" />
    </>
  );
  return (
    <div className="next-release">
      {preview && error !== null && !isChecking && (
        <p className="release-old" role="status">
          <Icon name="offline" />
          <span>
            {t(explain(error))} {t(R.mayBeOld)}
          </span>
          <Button size="sm" icon="refresh" onClick={() => void refresh()}>
            {t(R.lookAgain)}
          </Button>
        </p>
      )}
      {!preview ? (
        <Wait error={error} isChecking={isChecking} onRetry={() => void refresh()} />
      ) : isEmpty(preview) ? (
        <>
          <Track current={current} isChecking={isChecking}>
            {address && (
              <LinkButton variant="secondary" icon="play" href={address} target="_blank" rel="noopener">
                {t(R.seeInApp)}
              </LinkButton>
            )}
          </Track>
          {problems}
          <EmptyState
            illustration={<Mascot who="zero" expression="happy" />}
            title={t(R.upToDate)}
            text={t(R.upToDateText)}
            action={
              <LinkButton variant="secondary" icon="image" href="#/library">
                {t(R.openLibrary)}
              </LinkButton>
            }
          />
          {leftBehind && <LeftBehind {...leftBehind} />}
        </>
      ) : (
        <>
          <Track current={current} isChecking={isChecking} next={{ number: preview.nextRelease, title: words.title, count }}>
            <Button variant="primary" size="lg" icon="publish" disabled={isBlocked} aria-describedby={isBlocked ? 'release-stops' : undefined} onClick={() => setIsAsking(true)}>
              {t(R.publish, { number: n(preview.nextRelease) })}
            </Button>
          </Track>
          <div className="item-columns">
            <div className="item-main">
              {problems}
              {groups.length > 0 && <Changes groups={groups} number={preview.nextRelease} text={current ? t(R.since, { number: n(current.release) }) : t(R.everythingNew)} />}
              <PackChanges packs={preview.packs} />
              {leftBehind && <LeftBehind {...leftBehind} />}
            </div>
            <div className="item-side">
              <TryOut preview={preview} trial={trial} />
              <ReleaseWords words={words} isOwn={isOwn} onChange={write} onSuggest={() => write(null)} />
            </div>
          </div>
        </>
      )}
      {/* Stays on the screen while the page behind it moves on. */}
      <PublishDialog task={preview && { type: 'next', preview, words, count }} open={isAsking} onClose={() => setIsAsking(false)} onPublished={() => write(null)} />
    </div>
  );
}

/** Before anybody knows what the next release is, or when that cannot be found out. */
function Wait({ error, isChecking, onRetry }: { error: unknown; isChecking: boolean; onRetry(): void }) {
  const { t } = useLocale();
  if (error && !isChecking) {
    return (
      <EmptyState
        illustration={<Mascot who="one" expression="surprised" />}
        title={t(R.checkFailed)}
        text={t(explain(error))}
        action={
          <Button icon="refresh" onClick={onRetry}>
            {t(S.tryAgain)}
          </Button>
        }
      />
    );
  }
  return (
    <div className="release-wait" role="status">
      <Panel>
        <Skeleton lines={3} />
      </Panel>
      <p>
        <Spinner /> {t(R.checking)}
      </p>
    </div>
  );
}

interface TrackProps {
  current: PublishedRelease | undefined;
  /** Left out when there is nothing to publish. */
  next?: { number: number; title: LocalizedText; count: number };
  isChecking: boolean;
  /** What can be done here, at the end of the way. */
  children: ReactNode;
}

/** The way from the release that everybody has to the next one: two Zeros, and between them a One with what is new. */
function Track({ current, next, isChecking, children }: TrackProps) {
  const { t, tn, lang } = useLocale();
  return (
    <section className="track">
      <div className="track-stop">
        <ReleaseRing state={current ? 'live' : 'next'} number={current?.release ?? null} />
        <div>
          <span className="track-state">{current ? t(R.live) : t(R.nothingLive)}</span>
          {current && (
            <>
              <strong>{t(current.title) || t(R.untitled)}</strong>
              <small>
                <Line parts={[current.publishedBy, whenText(current.publishedAt, lang)]} />
              </small>
            </>
          )}
        </div>
      </div>
      {next && (
        <>
          <span className="track-way">
            <span>{tn(RP.changes, next.count)}</span>
            {isChecking ? <Spinner /> : <Icon name="forward" />}
          </span>
          <div className="track-stop">
            <ReleaseRing state="next" number={next.number} />
            <div>
              <span className="track-state">{t(R.comesNext)}</span>
              <strong>{t(next.title) || t(R.untitled)}</strong>
            </div>
          </div>
        </>
      )}
      <div className="track-go">{children}</div>
    </section>
  );
}
