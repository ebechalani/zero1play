import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Icon, Mascot } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, EmptyState, SearchField } from '@zero1/ui';
import { useItems } from '../../app/context.tsx';
import { S as APP } from '../../app/strings.ts';
import { useLeaveGuard } from '../../parts/ItemPage.tsx';
import { Page } from '../../parts/Page.tsx';
import { S as K } from '../../parts/strings.ts';
import { useSpot } from '../categories/spot.ts';
import { AddEntry } from './AddEntry.tsx';
import { Branches } from './Branch.tsx';
import { useWanted, walk } from './focus.ts';
import { GamesDialog } from './GamesDialog.tsx';
import { MoveDialog } from './MoveDialog.tsx';
import { PasteDialog } from './PasteDialog.tsx';
import { NEW, P, S } from './strings.ts';
import { branchOf, findIn, gamesIn, treeOf, type Entry } from './tree.ts';
import { calmDown, closeQuestion, goTo, openForm, search, ShownProvider, turn, useShown, useView } from './view.ts';
import './curriculum.css';

export function Screen() {
  const { t } = useLocale();
  // A curriculum can have more than a thousand entries. Nobody has to wait for the tree while they write.
  const newest = useHeld(
    useItems('curriculum'),
    useView((state) => state.isHeld),
  );
  const items = useDeferredValue(newest);
  const words = useDeferredValue(useView((state) => state.words.trim()));
  const activities = useItems('activity');
  const form = useView((state) => state.form);
  const tree = useMemo(() => treeOf(items), [items]);
  const games = useMemo(() => gamesIn(tree, activities), [tree, activities]);
  const found = useMemo(() => (words ? findIn(tree, words, form?.id) : null), [tree, words, form]);
  const shown = useMemo(() => ({ items, tree, games, found }), [items, tree, games, found]);
  const isNew = form?.id === null;
  const lost = useLost(tree.lost);
  useLeaveGuard(useView((state) => state.settle !== null));
  useSpot('curriculum');
  useEffect(() => calmDown, []);
  // Links may name the entry that they are about, as in `?entry=sample-g1`.
  const asked = useSearchParams()[0].get('entry');
  useEffect(() => {
    const entry = tree.byId.get(asked ?? '');
    if (entry) goTo(entry);
  }, [asked]);
  useWanted(items === newest);
  return (
    <Page
      title={t(APP.curriculum)}
      description={t(S.text)}
      className="curriculum"
      actions={
        <Button variant="primary" icon="plus" data-control="add" onClick={() => void openForm('add', null)}>
          {t(NEW.curriculum)}
        </Button>
      }
    >
      <ShownProvider value={shown}>
        {items.some(({ data }) => data.sample) && (
          <p className="curriculum-note">
            <Icon name="info" />
            <span>{t(S.sampleText)}</span>
          </p>
        )}
        {items.length > 0 && <Tools />}
        {items.length === 0 && !isNew && <EmptyState illustration={<Mascot who="zero" expression="waving" />} title={t(S.empty)} text={t(S.emptyText)} />}
        {found?.fitting.size === 0 && (
          <EmptyState
            illustration={<Mascot who="zero" expression="thinking" />}
            title={t(K.nothingFound)}
            text={t(K.nothingFoundText)}
            action={<Button onClick={() => search('')}>{t(K.showAll)}</Button>}
          />
        )}
        <div className="curriculum-tree" onKeyDown={walk}>
          <Branches entries={tree.roots} />
          {isNew && <AddEntry parent={null} />}
          {lost.length > 0 && (
            <section className="curriculum-lost">
              <h2>{t(S.lost)}</h2>
              <p className="quiet">{t(S.lostText)}</p>
              <Branches entries={lost} />
            </section>
          )}
        </div>
        <Questions />
      </ShownProvider>
    </Page>
  );
}

/** The last value before it was held. */
function useHeld<T>(value: T, isHeld: boolean): T {
  const [last, setLast] = useState(value);
  if (!isHeld && last !== value) setLast(value);
  return isHeld ? last : value;
}

/** What is still lost after a moment: when a branch comes back, its entries arrive before the one that they belong to. */
function useLost(entries: readonly Entry[]): readonly Entry[] {
  const now = entries.map(({ id }) => id).join();
  const [known, setKnown] = useState(now);
  useEffect(() => {
    const timer = setTimeout(() => setKnown(now), 1500);
    return () => clearTimeout(timer);
  }, [now]);
  return useMemo(() => entries.filter(({ id }) => known.split(',').includes(id)), [entries, known]);
}

function Tools() {
  const { t, tn } = useLocale();
  const { tree, found } = useShown();
  const words = useView((state) => state.words);
  const turned = useView((state) => state.turned);
  const inner = tree.roots.flatMap((root) => branchOf(root).slice(1)).filter(({ children }) => children.length > 0);
  const isAnyOpen = inner.some(({ id }) => turned.has(id));
  return (
    <div className="list-tools">
      <SearchField label={t(S.find)} value={words} onChange={search} />
      {!found && inner.length > 0 && (
        <Button variant="quiet" icon={isAnyOpen ? 'chevron-up' : 'chevron-down'} onClick={() => turn(inner, !isAnyOpen)}>
          {t(isAnyOpen ? S.closeAll : S.openAll)}
        </Button>
      )}
      <span className="quiet" role="status">
        {found && found.fitting.size > 0 && tn(P.found, found.fitting.size)}
      </span>
    </div>
  );
}

/** What is asked at the moment. */
function Questions() {
  const { tree } = useShown();
  const question = useView((state) => state.question);
  const entry = tree.byId.get(question?.id ?? '');
  if (!question || !entry) return null;
  if (question.kind === 'games') return <GamesDialog entry={entry} onClose={closeQuestion} />;
  if (question.kind === 'move') return <MoveDialog entry={entry} onClose={closeQuestion} />;
  return <PasteDialog entry={entry} text={question.text} onClose={closeQuestion} />;
}
