import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Mascot } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale, type Phrase } from '@zero1/i18n';
import { Button, EmptyState, LinkButton, Menu } from '@zero1/ui';
import { useCurrentRelease, useItems, useWorkspace } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { S as K } from '../../parts/strings.ts';
import { atTheTop, useGrowing } from '../library/shelf.ts';
import { ORDER_NAMES as BY, S as L } from '../library/strings.ts';
import { useSelection } from '../library/useSelection.ts';
import { COUNTED } from '../releases/kinds.ts';
import { ChosenBar } from './ChosenBar.tsx';
import { Filters } from './Filters.tsx';
import { broughtAlong, createFinder, EVERYTHING, isFiltered, ORDERS, type Order, type Search } from './find.ts';
import { useChecks } from './inspector/index.ts';
import { S } from './strings.ts';
import { Tiles } from './Tiles.tsx';
import './activities.css';

/** Stays in memory, so that opening a game and coming back is like looking up from a book. */
export const shelf = { search: EVERYTHING, list: atTheTop(), last: null as string | null };
/** Always the same function, so that the tiles need not be drawn again. */
const onOpen = (id: string) => void (shelf.last = id);

const ORDER_NAMES: Record<Order, Phrase> = { path: S.byPath, newest: BY.newest, changed: BY.changed, name: S.byName };

export function Screen() {
  const { t, tn, lang } = useLocale();
  const library = useLibrary();
  const { engines } = useWorkspace();
  const games = useItems('activity');
  const packs = useItems('pack');
  const lessons = useItems('sequence');
  const stories = useItems('mission');
  const releasedAt = useCurrentRelease()?.publishedAt;
  const { checks, isDone } = useChecks();
  const [params] = useSearchParams();
  // Other pages lead here with a world, for example `/activities?world=number-kingdom`.
  const [search, setSearch] = useState<Search>(() => (params.has('world') ? { ...EVERYTHING, world: params.get('world')! } : shelf.search));
  // The fields answer at once, the long list follows.
  const wanted = useDeferredValue(search);
  const [find] = useState(createFinder);
  const brought = useMemo(() => broughtAlong(packs, { lessons, stories }), [packs, lessons, stories]);
  const { revision } = library;
  // Problems only matter for the list when somebody asks for them.
  const checked = wanted.need === 'problems' ? checks : null;
  const found = useMemo(
    () => find(games, wanted, { library, engines, lang, releasedAt, brought, checks: checked ?? new Map() }),
    // The revision stands for the content of the library.
    [find, games, wanted, library, revision, engines, lang, releasedAt, brought, checked],
  );
  const ids = useMemo(() => found.map(({ id }) => id), [found]);
  const selection = useSelection(ids);
  const { count, end } = useGrowing(found.length, JSON.stringify(wanted), shelf.list);
  const [start] = useState(shelf.last);
  useEffect(() => void (shelf.search = search), [search]);
  useEffect(() => void (shelf.last = null), []);

  const add = (
    <LinkButton variant="primary" icon="plus" href={`#/activities/new${search.world && library.catalog.worlds.some(({ id }) => id === search.world) ? `?world=${encodeURIComponent(search.world)}` : ''}`}>
      {t(S.add)}
    </LinkButton>
  );
  if (games.length === 0) return <EmptyState illustration={<Mascot who="one" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={add} />;
  const showAll = () => setSearch({ ...EVERYTHING, order: search.order });
  const isChecking = search.need === 'problems' && !isDone;
  return (
    <Page title={t(APP.activities)} description={t(S.text)} actions={add} className="games">
      <Filters games={games} search={search} onSearch={setSearch} />
      <div className="games-count">
        <p role="status">{isChecking ? t(S.checking) : tn(COUNTED.activity, found.length)}</p>
        {found.some(({ id }) => !selection.chosen.has(id)) && (
          <Button size="sm" variant="quiet" onClick={() => selection.set([...selection.chosen, ...ids])}>
            {t(L.chooseAll)}
          </Button>
        )}
        {isFiltered(search) && (
          <Button size="sm" variant="quiet" icon="close" onClick={showAll}>
            {t(L.resetFilters)}
          </Button>
        )}
        <Menu
          label={t(L.order)}
          align="end"
          trigger={
            <Button size="sm" variant="quiet" icon="sort" className="games-order" aria-label={`${t(L.order)}: ${t(ORDER_NAMES[search.order])}`}>
              {t(ORDER_NAMES[search.order])}
            </Button>
          }
          entries={ORDERS.map((order) => ({ label: t(ORDER_NAMES[order]), checked: order === search.order, onSelect: () => setSearch({ ...search, order }) }))}
        />
      </div>
      {found.length > 0 ? (
        <Tiles games={found} all={games} count={count} byWorld={wanted.order === 'path'} checks={checks} brought={brought} selection={selection} start={start} onOpen={onOpen} />
      ) : (
        !isChecking && <EmptyState illustration={<Mascot who="one" expression="thinking" />} title={t(K.nothingFound)} text={t(K.nothingFoundText)} action={<Button onClick={showAll}>{t(L.resetFilters)}</Button>} />
      )}
      <div ref={end} />
      <ChosenBar found={found} selection={selection} />
    </Page>
  );
}
