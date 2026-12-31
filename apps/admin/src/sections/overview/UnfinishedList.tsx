import { useMemo, useState } from 'react';
import { Icon, Mascot, type IconName } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Panel } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { KINDS } from '../../parts/strings.ts';
import { S as STARTER } from '../../starter/strings.ts';
import { ItemRow } from '../releases/ItemRow.tsx';
import { More } from '../releases/More.tsx';
import type { NextReleaseView } from '../releases/useNextRelease.ts';
import { O, OP } from './strings.ts';
import { findUnfinished, type Unfinished, type UnfinishedId } from './unfinished.ts';

const ICONS: Record<UnfinishedId, IconName> = { activities: 'warning', rewards: 'gift', drafts: 'edit', 'name-en': 'translate', 'name-fr': 'translate', 'name-ar': 'translate', voices: 'microphone' };
const FIRST = 6;
const STEP = 24;

interface UnfinishedListProps {
  next: NextReleaseView;
  /** The Zero1 collection is there only in part. */
  isCut: boolean;
}

/** What still needs a hand. Every line opens to the things it is about. */
export function UnfinishedList({ next: { preview, troubles }, isCut }: UnfinishedListProps) {
  const { t, tn } = useLocale();
  const state = useStore(useWorkspace());
  const unfinished = useMemo(() => findUnfinished(state, troubles), [state, troubles]);
  const errors = troubles.filter((trouble) => trouble.level === 'error').length;
  const isFinished = preview !== null && errors === 0 && !isCut && unfinished.every((entry) => entry.id === 'voices');
  return (
    <Panel title={t(isFinished ? O.finished : O.unfinished)} description={isFinished ? t(O.finishedText) : undefined} actions={isFinished && <Mascot who="one" expression="happy" className="finished-mascot" />}>
      <ul className="unfinished">
        {isCut && (
          <li className="unfinished-line">
            <Icon name="download" />
            <span>{t(STARTER.goOnTitle)}</span>
          </li>
        )}
        {errors > 0 && (
          <li>
            <a className="unfinished-line" data-level="error" href="#/releases">
              <Icon name="error" />
              <span>{tn(OP.blocking, errors)}</span>
              <Icon name="chevron-right" className="unfinished-arrow" />
            </a>
          </li>
        )}
        {unfinished.map((entry) => (
          <li key={entry.id}>
            <Line entry={entry} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Line({ entry: { id, items, of } }: { entry: Unfinished }) {
  const { t, tn, n } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [shown, setShown] = useState(FIRST);
  return (
    <>
      <button type="button" className="unfinished-line" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <Icon name={ICONS[id]} />
        <span>
          {id === 'voices' ? t(O.voices, { done: n(of! - items.length), all: n(of!) }) : tn(OP[id], items.length)}
          {id === 'voices' && <small>{t(O.voicesText)}</small>}
        </span>
        <Icon name="chevron-down" className="unfinished-arrow" />
      </button>
      {isOpen && (
        <div className="unfinished-items">
          <ul className="change-rows">
            {items.slice(0, shown).map((item) => (
              <li key={`${item.kind}:${item.id}`}>
                <ItemRow kind={item.kind} id={item.id} item={item} detail={[t(KINDS[item.kind]), item.updatedBy]} />
              </li>
            ))}
          </ul>
          <More of={items.length} shown={shown} first={FIRST} step={STEP} onShow={setShown} />
        </div>
      )}
    </>
  );
}
