import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { LANG_INFO, LANGS, type Lang, type Resource } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale, YEARS } from '@zero1/i18n';
import { Button, cx, EmptyState, IconButton, Popover, SearchField, SelectField, useConfirm } from '@zero1/ui';
import { useStudio, useStudioNotes } from '../host.tsx';
import { EVERYTHING } from './find.ts';
import { ResourceTile } from './ResourceTile.tsx';
import { ShelfList } from './ShelfList.tsx';
import { PICTURES, S } from './strings.ts';
import { useGrowing } from './useGrowing.ts';
import type { LibrarySearch } from './useLibrarySearch.ts';
import './library.css';

const AGES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export interface ResourceBrowserProps {
  /** From `useLibrarySearch`, so that the screen around it knows what is in view. */
  state: LibrarySearch;
  /** What is chosen, in order. */
  chosen: readonly string[];
  /** Used in another role, such as the background of the scene. Shown with a tick. */
  marked?: readonly (string | null)[];
  /** Only one can be chosen. */
  single?: boolean;
  /** Nothing more can be chosen. What is chosen can still be given up. */
  full?: boolean;
  onChoose(resource: Resource): void;
  onLook?(resource: Resource): void;
  onPointerDown?(event: PointerEvent<HTMLElement>, resource: Resource): void;
  /** `wide`: the shelves stand next to the pictures. `narrow`: one after the other, for a side panel. */
  layout: 'wide' | 'narrow';
  /** Buttons next to the number of pictures. */
  actions?: ReactNode;
  /** Puts the cursor into the search field when a dialog opens. */
  autoFocus?: boolean;
  className?: string;
}

/** The library: shelves, search, filters and pictures. */
export function ResourceBrowser(props: ResourceBrowserProps) {
  const { state, chosen, marked = [], single, full, onChoose, onLook, onPointerDown, layout, actions, autoFocus, className } = props;
  const { search, change, found, shelves } = state;
  const { t, tn } = useLocale();
  const { notes: store } = useStudio();
  const notes = useStudioNotes((notesState) => notesState.notes);
  const confirm = useConfirm();
  const scroller = useRef<HTMLDivElement>(null);
  const { count, end } = useGrowing(found.length, `${search.shelf}|${search.words}|${search.group}|${search.age}|${search.fact}|${search.named}`);
  const places = useMemo(() => new Map(chosen.map((id, index) => [id, index + 1])), [chosen]);

  // With a single shelf, such as the backgrounds, there is nothing to choose from first.
  const simple = shelves.categories.length <= 1 && shelves.own.length === 0 && shelves.sets.length === 0;
  const [inside, setInside] = useState(layout === 'wide' || simple || search.shelf !== 'all');
  const showsShelves = layout === 'narrow' && !inside && !simple && search.words.trim() === '';
  const current = [...shelves.categories, ...shelves.sets, ...shelves.own].find(({ id }) => id === search.shelf);
  const title = current ? t(current.name) : t(search.shelf === 'favorites' ? S.favorites : search.shelf === 'recent' ? S.recent : S.all);

  const open = (shelf: string) => {
    change({ ...EVERYTHING, words: layout === 'wide' ? search.words : '', shelf });
    setInside(true);
    scroller.current?.scrollTo({ top: 0 });
  };
  const leave = () => {
    change(EVERYTHING);
    setInside(false);
  };
  const removeCollection = async (id: string) => {
    const sure = await confirm({ title: t(S.removeCollection), message: t(S.removeCollectionText), confirmLabel: t(S.delete), danger: true, icon: 'trash' });
    if (!sure) return;
    await store.removeCollection(id);
    open('all');
  };

  const field = (
    <SearchField
      className="lib-search"
      label={t(S.search)}
      placeholder={t(S.search)}
      value={search.words}
      onChange={(words) => change({ words })}
      data-autofocus={autoFocus || undefined}
    />
  );
  return (
    <div className={cx('lib', className)} data-layout={layout} data-simple={simple || undefined}>
      {layout === 'wide' && !simple && <ShelfList look="rows" shelves={shelves} current={search.shelf} onOpen={open} />}
      <div className="lib-main">
        <div className="lib-tools">
          {field}
          {(!showsShelves || state.filtered) && <Filters state={state} />}
        </div>
        <div className="lib-scroll" ref={scroller}>
          {showsShelves ? (
            <ShelfList look="cards" shelves={shelves} onOpen={open} />
          ) : (
            <>
              <div className="lib-head">
                {layout === 'narrow' && !simple && inside && <IconButton icon="back" size="sm" label={t(S.backToShelves)} onClick={leave} />}
                <h3>{title}</h3>
                <span role="status">{tn(PICTURES, found.length)}</span>
                {search.shelf.startsWith('own:') && (
                  <IconButton icon="trash" size="sm" label={t(S.removeCollection)} onClick={() => void removeCollection(search.shelf.slice(4))} />
                )}
                {actions}
              </div>
              {found.length === 0 ? (
                <Nothing state={state} onEverywhere={() => change({ ...EVERYTHING, words: search.words })} />
              ) : (
                <ul className="lib-grid" data-scenes={found[0].kind === 'background' || undefined}>
                  {found.slice(0, count).map((resource) => {
                    const isMarked = !places.has(resource.id) && marked.includes(resource.id);
                    const place = places.get(resource.id) ?? (isMarked ? 0 : null);
                    return (
                      <ResourceTile
                        key={resource.id}
                        resource={resource}
                        place={place}
                        single={single || isMarked}
                        favorite={notes.get(resource.id)?.favorite}
                        disabled={full && place === null && !single}
                        onChoose={onChoose}
                        onLook={onLook}
                        onPointerDown={onPointerDown}
                      />
                    );
                  })}
                </ul>
              )}
              <span ref={end} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Nothing({ state: { search, filtered, change }, onEverywhere }: { state: LibrarySearch; onEverywhere(): void }) {
  const { t } = useLocale();
  const searching = filtered || search.words.trim() !== '';
  if (!searching) {
    const [title, text] =
      search.shelf === 'favorites' ? [S.noFavorites, S.noFavoritesText] : search.shelf === 'recent' ? [S.noRecent, S.noRecentText] : [S.emptyCollection, S.emptyCollectionText];
    return <EmptyState title={t(title)} text={t(text)} />;
  }
  return (
    <EmptyState
      title={t(S.nothing)}
      text={t(S.nothingText)}
      action={
        filtered ? (
          <Button onClick={() => change({ group: '', age: null, fact: '', named: null })}>{t(S.resetFilters)}</Button>
        ) : (
          search.shelf !== 'all' && <Button onClick={onEverywhere}>{t(S.searchEverywhere)}</Button>
        )
      }
    />
  );
}

/** Everything one rarely needs, behind one button. */
function Filters({ state: { search, change, options, filtered } }: { state: LibrarySearch }) {
  const { t, tn } = useLocale();
  const { catalog } = useLibrary();
  const groups = catalog.categories.flatMap((category) => category.subcategories).filter(({ id }) => options.groups.includes(id));
  const facts = catalog.attributes
    .map((attribute) => ({
      label: t(attribute.name),
      options: attribute.values.filter((value) => options.facts.includes(`${attribute.id}:${value.id}`)).map((value) => ({ value: `${attribute.id}:${value.id}`, label: t(value.name) })),
    }))
    .filter((group) => group.options.length > 0);
  return (
    <Popover
      label={t(S.filters)}
      align="end"
      className="lib-filters"
      trigger={
        <button type="button" className="z1-btn z1-btn-icon" data-variant={filtered ? 'primary' : 'secondary'} data-size="md" aria-label={t(S.filters)}>
          <Icon name="filter" />
        </button>
      }
    >
      {groups.length > 0 && (
        <SelectField
          label={t(S.group)}
          value={search.group}
          onChange={(group) => change({ group })}
          options={[{ value: '', label: t(S.allGroups) }, ...groups.map(({ id, name }) => ({ value: id, label: t(name) }))]}
        />
      )}
      <SelectField
        label={t(S.age)}
        value={String(search.age ?? '')}
        onChange={(age) => change({ age: age ? Number(age) : null })}
        options={[{ value: '', label: t(S.anyAge) }, ...AGES.map((age) => ({ value: String(age), label: tn(YEARS, age) }))]}
      />
      {facts.length > 0 && (
        <SelectField label={t(S.fact)} value={search.fact} onChange={(fact) => change({ fact })} options={[{ value: '', label: t(S.anyFact) }, ...facts]} />
      )}
      <SelectField
        label={t(S.named)}
        value={search.named ?? ''}
        onChange={(named) => change({ named: (named || null) as Lang | null })}
        options={[{ value: '', label: t(S.anyLanguage) }, ...LANGS.map((lang) => ({ value: lang, label: LANG_INFO[lang].nativeName }))]}
      />
      {filtered && (
        <Button icon="close" onClick={() => change({ group: '', age: null, fact: '', named: null })}>
          {t(S.resetFilters)}
        </Button>
      )}
    </Popover>
  );
}
