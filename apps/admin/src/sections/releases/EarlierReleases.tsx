import { useRef, useState } from 'react';
import { Mascot } from '@zero1/art';
import type { PublishedRelease } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Badge, Button, EmptyState, formatBytes, Panel } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { momentText } from '../../parts/dates.ts';
import { COUNTED } from './kinds.ts';
import { Line } from './Line.tsx';
import { PackLook } from './PackChanges.tsx';
import { PublishDialog } from './PublishDialog.tsx';
import { ReleaseRing } from './ReleaseRing.tsx';
import { R, RP } from './strings.ts';

const FIRST = 10;

/** Every release there ever was. Each one can go out again. */
export function EarlierReleases() {
  const { t, tn } = useLocale();
  const releases = useStore(useWorkspace(), (state) => state.releases);
  const [shown, setShown] = useState(FIRST);
  const [chosen, setChosen] = useState<PublishedRelease>();
  const [isAsking, setIsAsking] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  if (releases.length === 0) return <EmptyState illustration={<Mascot who="one" expression="explaining" />} title={t(R.noneYet)} text={t(R.noneYetText)} />;
  return (
    <>
      <ol className="release-track" ref={list}>
        {releases.slice(0, shown).map((release) => (
          <Release
            key={release.release}
            release={release}
            onGoBack={() => {
              setChosen(release);
              setIsAsking(true);
            }}
          />
        ))}
      </ol>
      {releases.length > shown && (
        <Button icon="chevron-down" className="release-more" onClick={() => setShown(shown + FIRST)}>
          {tn(RP.showAll, Math.min(FIRST, releases.length - shown))}
        </Button>
      )}
      {chosen && <PublishDialog task={{ type: 'again', release: chosen, next: releases[0].release + 1 }} open={isAsking} onClose={() => setIsAsking(false)} onPublished={() => list.current?.scrollIntoView({ block: 'start' })} />}
    </>
  );
}

function Release({ release: { release, title, notes, publishedAt, publishedBy, packs, restoredFrom, current }, onGoBack }: { release: PublishedRelease; onGoBack(): void }) {
  const { t, tn, n, lang } = useLocale();
  const [isOpen, setIsOpen] = useState(current);
  return (
    <li data-current={current || undefined}>
      <ReleaseRing state={current ? 'live' : 'earlier'} number={release} />
      <Panel>
        <div className="release-head">
          <div>
            <h3>{t(title) || t(R.untitled)}</h3>
            <p>
              <Line parts={[publishedBy, momentText(publishedAt, lang)]} />
            </p>
          </div>
          <div className="release-badges">
            {current && (
              <Badge tone="leaf" dot>
                {t(R.live)}
              </Badge>
            )}
            {restoredFrom !== null && (
              <Badge tone="blue" icon="undo">
                {t(R.restoredFrom, { number: n(restoredFrom) })}
              </Badge>
            )}
          </div>
        </div>
        {t(notes) && <p className="release-notes">{t(notes)}</p>}
        <div className="release-tools">
          <Button size="sm" variant="quiet" icon={isOpen ? 'chevron-up' : 'chevron-down'} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
            {t(R.whatIsInside)}
          </Button>
          {!current && (
            <Button size="sm" icon="undo" onClick={onGoBack}>
              {t(R.goBack)}
            </Button>
          )}
        </div>
        {isOpen && (
          <ul className="release-packs">
            {packs.map((pack) => (
              <li key={pack.id}>
                <PackLook id={pack.id} color={pack.color} cover={pack.cover} />
                <span className="item-row-text">
                  <strong>{t(pack.name)}</strong>
                  <small>
                    <Line parts={[tn(COUNTED.resource, pack.counts.resources), tn(COUNTED.activity, pack.counts.activities), formatBytes(pack.bytes, lang)]} />
                  </small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </li>
  );
}
