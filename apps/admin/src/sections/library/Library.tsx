import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useStore } from 'zustand';
import { Mascot } from '@zero1/art';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Chip, EmptyState, LinkButton, Menu, Segmented } from '@zero1/ui';
import { useCurrentRelease, useItems, useWorkspace } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { Page } from '../../parts/Page.tsx';
import { S as K } from '../../parts/strings.ts';
import { ChosenBar } from './ChosenBar.tsx';
import { Filters } from './Filters.tsx';
import { EVERYTHING, isFiltered, ORDERS } from './find.ts';
import { NamesTable } from './NamesTable.tsx';
import { SaveNote, useEdits } from './SaveNote.tsx';
import { thingsOf } from './save.ts';
import { lookForMissing, shelf, useFound, useGrowing } from './shelf.ts';
import { ORDER_NAMES, P, S } from './strings.ts';
import { Tiles } from './Tiles.tsx';
import { AddFilesButton, DropEverywhere } from './upload/add.tsx';
import { HowFar } from './upload/HowFar.tsx';
import { NewThings } from './upload/NewThings.tsx';
import { uploadsOf } from './upload/uploads.ts';
import { useSelection } from './useSelection.ts';
import './library.css';

export function Screen() {
  const [params] = useSearchParams();
  return <DropEverywhere>{params.has('new') ? <NewThings /> : <Shelf />}</DropEverywhere>;
}

function Shelf() {
  const { t, tn, lang } = useLocale();
  const { catalog } = useLibrary();
  const things = useItems('resource');
  const current = useCurrentRelease();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => {
    lookForMissing(params.get('missing'));
    return shelf.search;
  });
  const [view, setView] = useState(shelf.view);
  const [only, setOnly] = useState<ReadonlySet<string> | null>(null);
  const edits = useEdits();
  // The field and the switch answer at once, the long list follows.
  const wanted = useDeferredValue(search);
  const shown = useDeferredValue(view);
  const { found: all, isOutdated, refresh } = useFound(things, wanted, catalog, lang, current?.publishedAt);
  const found = useMemo(() => (only ? all.filter(({ id }) => only.has(id)) : all), [all, only]);
  const ids = useMemo(() => found.map(({ id }) => id), [found]);
  const selection = useSelection(ids);
  const { count, end } = useGrowing(found.length, `${JSON.stringify(wanted)} ${only !== null}`, shelf.list);
  const [start] = useState(shelf.last);

  useEffect(() => {
    Object.assign(shelf, { search, view, ids, back: '/library' });
  }, [search, view, ids]);
  useEffect(() => void (shelf.last = null), []);

  const add = (
    <>
      <LinkButton variant="secondary" icon="plus" href="#/library/new">
        {t(S.addDrawn)}
      </LinkButton>
      <AddFilesButton variant="primary" />
    </>
  );
  if (things.length === 0) return <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} action={<span className="page-actions">{add}</span>} />;
  const show = (next: typeof search) => {
    setOnly(null);
    setSearch(next);
  };
  const showAll = () => show({ ...EVERYTHING, order: search.order });
  return (
    <Page title={t(APP.library)} description={t(S.text)} actions={add} className="library">
      <StillNew />
      <Filters things={things} search={search} onSearch={show} />
      <div className="library-count">
        <p role="status">{tn(P.things, found.length)}</p>
        {found.some(({ id }) => !selection.chosen.has(id)) && (
          <Button size="sm" variant="quiet" onClick={() => selection.set([...selection.chosen, ...ids])}>
            {t(S.chooseAll)}
          </Button>
        )}
        {isFiltered(search) && (
          <Button size="sm" variant="quiet" icon="close" onClick={showAll}>
            {t(S.resetFilters)}
          </Button>
        )}
        {only && <Chip label={t(S.onlyChosen)} onRemove={() => setOnly(null)} />}
        {isOutdated && isFiltered(wanted) && (
          <p>
            {t(S.outdated)}{' '}
            <Button variant="quiet" size="sm" icon="refresh" onClick={refresh}>
              {t(S.refresh)}
            </Button>
          </p>
        )}
        {view === 'table' && <SaveNote edits={edits} />}
        <div className="library-view">
          <Menu
            label={t(S.order)}
            align="end"
            trigger={
              <Button size="sm" variant="quiet" icon="sort" aria-label={`${t(S.order)}: ${t(ORDER_NAMES[search.order])}`}>
                {t(ORDER_NAMES[search.order])}
              </Button>
            }
            entries={ORDERS.map((order) => ({ label: t(ORDER_NAMES[order]), checked: order === search.order, onSelect: () => setSearch({ ...search, order }) }))}
          />
          <Segmented
            label={t(S.view)}
            hideLabel
            value={view}
            onChange={setView}
            options={[
              { value: 'tiles', label: t(S.tiles), icon: 'grid' },
              { value: 'table', label: t(S.table), icon: 'list' },
            ]}
          />
        </div>
      </div>
      {found.length === 0 ? (
        <EmptyState
          illustration={<Mascot who="one" expression="thinking" />}
          title={t(K.nothingFound)}
          text={t(K.nothingFoundText)}
          action={<Button onClick={showAll}>{t(S.resetFilters)}</Button>}
        />
      ) : shown === 'tiles' ? (
        <Tiles things={found} count={count} selection={selection} start={start} />
      ) : (
        <>
          <p className="quiet library-table-help">{t(S.tableHelp)}</p>
          <NamesTable things={found} count={count} selection={selection} start={start} edits={edits} />
        </>
      )}
      <div ref={end} />
      <ChosenBar
        found={found}
        selection={selection}
        onNames={() => {
          setOnly(selection.chosen);
          setView('table');
        }}
      />
    </Page>
  );
}

/** The new things of today, when somebody has left them for a moment. */
function StillNew() {
  const { t } = useLocale();
  const workspace = useWorkspace();
  const list = useStore(uploadsOf(workspace), (state) => state.list);
  if (list.length === 0) return null;
  const things = thingsOf(workspace, list.flatMap(({ state, thingId }) => (state === 'saved' && thingId ? [thingId] : [])));
  return (
    <div className="library-still-new">
      <Mascot who="zero" expression="waving" still />
      <p>
        <strong>{t(S.waitingNames)}</strong>
        <span>
          <HowFar things={things} />
        </span>
      </p>
      <LinkButton variant="primary" iconEnd="forward" href="#/library?new">
        {t(S.goOn)}
      </LinkButton>
    </div>
  );
}
