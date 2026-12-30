import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useStore } from 'zustand';
import { Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, Chip, EmptyState, SearchField, SelectField } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { useLeaveGuard } from '../../parts/ItemPage.tsx';
import { Page } from '../../parts/Page.tsx';
import { S as K } from '../../parts/strings.ts';
import { groupBy } from '../library/find.ts';
import { atTheTop, useGrowing } from '../library/shelf.ts';
import { S as L } from '../library/strings.ts';
import phrases from './app-phrases.ts';
import { isIncomplete, type Edits } from './edits.ts';
import { SaveNote, UndoButton, useEdits } from './SaveNote.tsx';
import { GROUPS, P, S } from './strings.ts';
import { placeName, TextsTable } from './TextsTable.tsx';
import { createFinder, EVERYTHING, ownText, textsOf, type Search, type Text } from './texts.ts';
import '../library/library.css';
import './translations.css';

const TEXTS = textsOf(phrases);
const TEXT_OF = new Map(TEXTS.flatMap((text) => text.phrases.map(({ id }) => [id, text])));
const PLACES = groupBy([...new Set(TEXTS.map(({ place }) => place))], ({ group }) => group);
const find = createFinder(TEXTS);

/** The page as it was left. */
const desk = { search: EVERYTHING, list: atTheTop() };

/** Links from the log or from a release name the text that they are about. It stands first then. */
function lookFor(id: string | null) {
  const phrase = phrases.find((one) => one.id === id);
  if (phrase) Object.assign(desk, { search: { ...EVERYTHING, words: phrase.en || phrase.ar }, list: atTheTop() });
}

/** Looks texts up and then holds on to them. Somebody who rewords what was found must not see it vanish. */
function useFound(search: Search, edits: Edits): readonly Text[] {
  const look = () => ({ search, texts: find(search, edits.ownOf) });
  const [held, setHeld] = useState(look);
  if (held.search !== search) setHeld(look());
  return held.texts;
}

export function Screen() {
  const { t, tn, n } = useLocale();
  const edits = useEdits();
  const items = useItems('translation');
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => {
    lookFor(params.get('text'));
    return desk.search;
  });
  // The field answers at once, the long list follows.
  const wanted = useDeferredValue(search);
  const found = useFound(wanted, edits);
  const { count, end } = useGrowing(found.length, wanted, desk.list);
  const ownCount = useMemo(() => new Set(items.flatMap((item) => (Object.keys(ownText(item)).length > 0 ? (TEXT_OF.get(item.id) ?? []) : []))).size, [items]);
  const change = (part: Partial<Search>) => setSearch({ ...search, ...part });
  useEffect(() => void (desk.search = search), [search]);

  useLeaveGuard(useStore(edits, ({ typed }) => [...typed.values()].some(isIncomplete)));
  useEffect(() => () => edits.dropIncomplete(), [edits]);
  /** Somebody asked for a text that is not on the page. It is there once the list has changed. */
  const isAsked = useRef(false);
  const goToIncomplete = () => {
    const field = document.querySelector<HTMLElement>('.texts [aria-invalid]');
    field?.focus();
    return field !== null;
  };
  const showIncomplete = () => {
    const wording = [...edits.getState().typed.values()].find(isIncomplete);
    if (!wording || goToIncomplete()) return;
    isAsked.current = true;
    setSearch({ ...EVERYTHING, words: wording.phrase[wording.lang] });
  };
  useEffect(() => {
    if (isAsked.current) goToIncomplete();
    isAsked.current = false;
  }, [found]);

  return (
    <Page title={t(APP.translations)} description={t(S.text)} className="library">
      <div className="library-filter-row">
        <SearchField label={t(L.search)} value={search.words} onChange={(words) => change({ words })} />
        <SelectField
          label={t(S.place)}
          hideLabel
          data-set={search.place !== '' || undefined}
          value={search.place}
          onChange={(place) => change({ place })}
          options={[{ value: '', label: t(S.allPlaces) }, ...[...PLACES].map(([group, places]) => ({ label: t(GROUPS[group]), options: places.map((place) => ({ value: place.id, label: t(placeName(place)) })) }))]}
        />
        <Chip label={`${t(S.onlyOwn)} (${n(ownCount)})`} selected={search.onlyOwn} onSelect={(onlyOwn) => change({ onlyOwn })} />
      </div>
      <div className="library-count">
        <p role="status">{tn(P.texts, found.length)}</p>
        <SaveNote edits={edits} onShow={showIncomplete} />
        <UndoButton edits={edits} />
      </div>
      {found.length > 0 ? (
        <>
          <p className="quiet texts-help">{t(S.help, { example: '{name}' })}</p>
          <TextsTable texts={found.slice(0, count)} edits={edits} />
        </>
      ) : (
        <EmptyState
          illustration={<Mascot who="one" expression="thinking" />}
          title={t(wanted.onlyOwn && ownCount === 0 ? S.noneOwn : K.nothingFound)}
          text={t(wanted.onlyOwn && ownCount === 0 ? S.noneOwnText : S.elsewhere)}
          action={<Button onClick={() => setSearch(EVERYTHING)}>{t(K.showAll)}</Button>}
        />
      )}
      <div ref={end} />
    </Page>
  );
}
