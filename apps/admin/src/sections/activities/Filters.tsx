import { useMemo, useState } from 'react';
import { LANG_INFO, LANGS, type Lang, type Status } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { WorldPicture } from '@zero1/player';
import { Chip, IconButton, SearchField, SelectField } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S as C } from '../categories/strings.ts';
import { S as L } from '../library/strings.ts';
import type { Game } from '../worlds/games.ts';
import { NO_WORLD, type Need, type Search } from './find.ts';
import { gameName, S } from './strings.ts';

const AGES = Array.from({ length: 10 }, (_, i) => i + 3);

interface FiltersProps {
  games: readonly Game[];
  search: Search;
  onSearch(search: Search): void;
}

/** What to look for. The islands are always in view, because that is how people think: "the games of the kingdom". */
export function Filters({ games, search, onSearch }: FiltersProps) {
  const { t, n, lang } = useLocale();
  const { worlds } = useLibrary().catalog;
  const change = (part: Partial<Search>) => onSearch({ ...search, ...part });
  const [more, setMore] = useState(search.lang !== '' || search.age !== '');
  const { counts, kinds } = useMemo(() => {
    const counts = new Map<string, number>();
    const known = new Set(worlds.map(({ id }) => id));
    for (const { data } of games) {
      const world = known.has(data.worldId ?? '') ? data.worldId! : NO_WORLD;
      counts.set(world, (counts.get(world) ?? 0) + 1);
    }
    return { counts, kinds: [...new Set(games.map(({ data }) => data.engine.id))] };
  }, [games, worlds]);
  const engines = kinds.map((id) => ({ value: id, label: t(gameName(id)) })).sort((a, b) => a.label.localeCompare(b.label, lang));
  const shown = worlds.filter(({ id }) => counts.has(id) || search.world === id);

  return (
    <div className="games-filters" data-open={more || undefined}>
      <div className="games-worlds" role="group" aria-label={t(C.world)}>
        {shown.map((world) => (
          <Chip
            key={world.id}
            label={t(world.name) || world.id}
            picture={
              <span className="games-island">
                <WorldPicture world={world} still />
              </span>
            }
            selected={search.world === world.id}
            onSelect={(on) => change({ world: on ? world.id : '' })}
          />
        ))}
        {counts.has(NO_WORLD) && <Chip label={t(S.noWorld)} selected={search.world === NO_WORLD} onSelect={(on) => change({ world: on ? NO_WORLD : '' })} />}
      </div>
      <div className="games-filter-row">
        <SearchField label={t(K.search)} value={search.words} onChange={(words) => change({ words })} />
        <SelectField label={t(S.game)} hideLabel data-set={search.engine !== '' || undefined} value={search.engine} onChange={(engine) => change({ engine })} options={[{ value: '', label: t(S.allGames) }, ...engines]} />
        <SelectField<Status | 'waiting' | ''>
          label={t(K.status)}
          hideLabel
          data-set={search.status !== '' || undefined}
          value={search.status}
          onChange={(status) => change({ status })}
          options={[
            { value: '', label: t(L.allStates) },
            { value: 'draft', label: t(K.draft) },
            { value: 'published', label: t(K.published) },
            { value: 'hidden', label: t(K.hidden) },
            { value: 'waiting', label: t(L.waiting) },
          ]}
        />
        <SelectField<Need | ''>
          label={t(S.need)}
          hideLabel
          data-set={search.need !== '' || undefined}
          value={search.need}
          onChange={(need) => change({ need })}
          options={[
            { value: '', label: t(S.need) },
            { value: 'problems', label: t(S.needsProblem) },
            { value: 'home', label: t(S.needsHome) },
            { value: 'new', label: t(S.needsNew) },
          ]}
        />
        <IconButton icon="filter" label={t(L.moreFilters)} pressed={more} onClick={() => setMore(!more)} />
      </div>
      {more && (
        <div className="games-filter-row">
          <SelectField<Lang | ''>
            label={t(K.languages)}
            hideLabel
            data-set={search.lang !== '' || undefined}
            value={search.lang}
            onChange={(next) => change({ lang: next })}
            options={[{ value: '', label: t(S.anyLanguage) }, ...LANGS.map((one) => ({ value: one, label: LANG_INFO[one].nativeName }))]}
          />
          <SelectField label={t(K.ages)} hideLabel data-set={search.age !== '' || undefined} value={search.age} onChange={(age) => change({ age })} options={[{ value: '', label: t(S.anyAge) }, ...AGES.map((age) => ({ value: String(age), label: `${n(age)} ${t(K.years)}` }))]} />
        </div>
      )}
    </div>
  );
}
