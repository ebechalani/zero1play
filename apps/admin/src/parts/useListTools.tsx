import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import { Mascot } from '@zero1/art';
import { LANGS, searchKey, type AdminItem, type ItemKind, type Status } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, SearchField, Segmented } from '@zero1/ui';
import { nameOf } from '../app/workspace.ts';
import { S } from './strings.ts';

/** Does a name in any language, or the id, contain all the words? */
export function matches(item: AdminItem, words: string): boolean {
  const name = nameOf(item.kind, item.data);
  const text = searchKey([item.id, ...LANGS.map((lang) => name[lang] ?? '')].join(' '));
  return searchKey(words)
    .split(/\s+/)
    .every((word) => text.includes(word));
}

/** Searching a list by name and by state. `tools` goes above the list, `nothing` takes its place when nothing fits. */
export function useListTools<K extends ItemKind>(items: readonly AdminItem<K>[], more?: ReactNode): { found: AdminItem<K>[]; tools: ReactNode; nothing: ReactNode; isFiltered: boolean } {
  const { t } = useLocale();
  const [words, setWords] = useState('');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const wanted = useDeferredValue(words);
  const found = useMemo(() => items.filter((item) => (status === 'all' || item.status === status) && (!wanted.trim() || matches(item as AdminItem, wanted))), [items, status, wanted]);
  const states = ['all', 'draft', 'published', 'hidden'] as const;
  return {
    found,
    isFiltered: status !== 'all' || wanted.trim() !== '',
    tools: (
      <div className="list-tools">
        <SearchField label={t(S.search)} value={words} onChange={setWords} />
        <Segmented label={t(S.status)} hideLabel value={status} onChange={setStatus} options={states.map((value) => ({ value, label: t(S[value]) }))} />
        {more}
      </div>
    ),
    nothing: (
      <EmptyState
        illustration={<Mascot who="one" expression="thinking" />}
        title={t(S.nothingFound)}
        text={t(S.nothingFoundText)}
        action={
          <Button
            onClick={() => {
              setWords('');
              setStatus('all');
            }}
          >
            {t(S.showAll)}
          </Button>
        }
      />
    ),
  };
}
