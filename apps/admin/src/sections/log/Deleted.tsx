import { useCallback, useEffect, useMemo, useState } from 'react';
import { Mascot } from '@zero1/art';
import { searchKey } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, SearchField, Skeleton } from '@zero1/ui';
import { useStore } from 'zustand';
import { useWorkspace } from '../../app/context.tsx';
import { explain } from '../../app/errors.ts';
import { S } from '../../app/strings.ts';
import { nameOf } from '../../app/workspace.ts';
import { KINDS, S as PARTS } from '../../parts/strings.ts';
import { BringBack } from '../releases/BringBack.tsx';
import { keyOfDeleted, lastVersionsOf, listDeleted, type DeletedItem } from '../releases/deleted.ts';
import { ItemLook } from '../releases/ItemLook.tsx';
import { useShown } from '../releases/ItemRow.tsx';
import { Line } from '../releases/Line.tsx';
import { whenText } from '../releases/when.ts';
import { L } from './strings.ts';
import { useAnswer } from './useAnswer.ts';

const FIRST = 40;
/** The names in other languages are asked for one by one. */
const MOST_SEARCHED = 200;

/** What was deleted and can come back. */
export function Deleted() {
  const { t } = useLocale();
  const { backend } = useWorkspace();
  const [words, setWords] = useState('');
  const [shown, setShown] = useState(FIRST);
  const { value: deleted, error, isLoading, ask } = useAnswer(useCallback(() => listDeleted(backend), [backend]));
  const versions = lastVersionsOf(backend);
  const known = useStore(versions);
  useEffect(() => {
    if (words) for (const item of deleted?.slice(0, MOST_SEARCHED) ?? []) versions.ask(item);
  }, [words, deleted, versions]);
  const found = useMemo(() => {
    const wanted = searchKey(words);
    return (deleted ?? []).filter((item) => {
      const last = known.get(keyOfDeleted(item));
      return searchKey([item.id, item.name, ...Object.values(last ? nameOf(item.kind, last.data) : {})].join(' ')).includes(wanted);
    });
  }, [deleted, known, words]);

  if (!deleted) {
    return error ? (
      <EmptyState illustration={<Mascot who="one" expression="surprised" />} title={t(explain(error))} action={<Button icon="refresh" loading={isLoading} onClick={ask}>{t(S.tryAgain)}</Button>} />
    ) : (
      <Skeleton lines={6} />
    );
  }
  if (deleted.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="happy" />} title={t(L.noneDeleted)} text={t(L.noneDeletedText)} />;
  return (
    <div className="log">
      <p className="quiet">{t(L.deletedText)}</p>
      {deleted.length > 8 && <SearchField label={t(PARTS.search)} value={words} onChange={setWords} className="log-search" />}
      {found.length === 0 && <EmptyState title={t(PARTS.nothingFound)} text={t(PARTS.nothingFoundText)} />}
      <ul className="deleted-list">
        {found.slice(0, shown).map((item) => (
          <li key={keyOfDeleted(item)}>
            <Row item={item} onDone={ask} />
          </li>
        ))}
      </ul>
      {found.length > shown && (
        <Button icon="chevron-down" onClick={() => setShown(shown + FIRST)}>
          {t(L.older)}
        </Button>
      )}
    </div>
  );
}

function Row({ item, onDone }: { item: DeletedItem; onDone(): void }) {
  const { t, lang } = useLocale();
  const { kind, id, who, removedAt } = item;
  const { look, name } = useShown({ kind, id, was: item });
  return (
    <>
      <ItemLook kind={kind} item={look} />
      <span className="item-row-text">
        <strong>
          <bdi>{name}</bdi>
        </strong>
        <small>
          <Line parts={[t(KINDS[kind]), who, whenText(removedAt, lang)]} />
        </small>
      </span>
      <BringBack item={item} name={name} onDone={onDone} />
    </>
  );
}
