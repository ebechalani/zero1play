import { useMemo, useState } from 'react';
import { RESOURCE_KINDS, type Status } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Chip, IconButton, SearchField, SelectField } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { useCategoryOptions } from './CategoryField.tsx';
import { coverOf, gapsOf, GAPS, groupBy, NO_CATEGORY, type Gap, type Search, type Thing } from './find.ts';
import { GAP_NAMES, KINDS, S } from './strings.ts';
import { TagInput, useTags } from './TagsField.tsx';
import { Look } from './Tiles.tsx';

interface FiltersProps {
  things: readonly Thing[];
  search: Search;
  onSearch(search: Search): void;
}

/** What to look for. The kinds are always in view, because that is how people think: "the letters", "the animals". */
export function Filters({ things, search, onSearch }: FiltersProps) {
  const { t, n } = useLocale();
  const { catalog } = useLibrary();
  const change = (part: Partial<Search>) => onSearch({ ...search, ...part });
  const [more, setMore] = useState(search.tag !== '' || search.collection !== '');
  const { labelOf } = useTags();
  const categories = useCategoryOptions(catalog);

  const kinds = useMemo(() => {
    const byKind = groupBy(things, ({ data }) => data.kind);
    return RESOURCE_KINDS.flatMap((kind) => {
      const some = byKind.get(kind);
      return some ? [{ kind, cover: coverOf(some, catalog.categories) }] : [];
    });
  }, [things, catalog.categories]);
  const gaps = useMemo(() => {
    const known = new Set(catalog.categories.map(({ id }) => id));
    const counts = new Map<Gap, number>();
    for (const { data } of things) for (const gap of gapsOf(data, known)) counts.set(gap, (counts.get(gap) ?? 0) + 1);
    return GAPS.flatMap((gap) => (counts.has(gap) || search.gap === gap ? [{ value: gap, label: `${t(GAP_NAMES[gap])} (${n(counts.get(gap) ?? 0)})` }] : []));
  }, [things, catalog.categories, search.gap, t, n]);
  const hasUnsorted = search.category === NO_CATEGORY || things.some(({ data }) => data.category === NO_CATEGORY);

  return (
    <div className="library-filters" data-open={more || undefined}>
      <div className="library-kinds" role="group" aria-label={t(S.kind)}>
        {kinds.map(({ kind, cover }) => (
          <Chip
            key={kind}
            label={t(KINDS[kind])}
            picture={
              <span className="library-cover">
                <Look resource={cover} />
              </span>
            }
            selected={search.kind === kind}
            onSelect={(on) => change({ kind: on ? kind : '' })}
          />
        ))}
      </div>
      <div className="library-filter-row">
        <SearchField label={t(S.search)} value={search.words} onChange={(words) => change({ words })} />
        <SelectField
          label={t(S.category)}
          hideLabel
          data-set={search.category !== '' || undefined}
          value={search.category}
          onChange={(category) => change({ category })}
          options={[{ value: '', label: t(S.allCategories) }, ...(hasUnsorted ? [{ value: NO_CATEGORY, label: t(S.noCategory) }] : []), ...categories]}
        />
        <SelectField<Gap | ''> label={t(S.missing)} hideLabel data-set={search.gap !== '' || undefined} value={search.gap} onChange={(gap) => change({ gap })} options={[{ value: '', label: t(S.missing) }, ...gaps]} />
        <SelectField<Status | 'waiting' | ''>
          label={t(K.status)}
          hideLabel
          data-set={search.status !== '' || undefined}
          value={search.status}
          onChange={(status) => change({ status })}
          options={[
            { value: '', label: t(S.allStates) },
            { value: 'draft', label: t(K.draft) },
            { value: 'published', label: t(K.published) },
            { value: 'hidden', label: t(K.hidden) },
            { value: 'waiting', label: t(S.waiting) },
          ]}
        />
        <IconButton icon="filter" label={t(S.moreFilters)} pressed={more} onClick={() => setMore(!more)} />
      </div>
      {more && (
        <div className="library-filter-row">
          <SelectField
            label={t(S.collection)}
            hideLabel
            value={search.collection}
            onChange={(collection) => change({ collection })}
            options={[{ value: '', label: t(S.allCollections) }, ...catalog.collections.map(({ id, name }) => ({ value: id, label: t(name) || id }))]}
          />
          {search.tag ? <Chip icon="tag" label={labelOf(search.tag)} onRemove={() => change({ tag: '' })} /> : <TagInput label={t(S.tags)} hideLabel onlyKnown onAdd={(tag) => change({ tag })} />}
        </div>
      )}
    </div>
  );
}
