import { useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { newId, zCategory, type AdminItem, type Category } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { ShelfList } from '@zero1/studio/library/ShelfList.tsx';
import { Button, LinkButton, LocalizedField, Panel, SWATCHES } from '@zero1/ui';
import { useItems, useWorkspace } from '../../app/context.tsx';
import { NotFound } from '../../app/failures.tsx';
import { editorPath } from '../../app/nav.ts';
import { ItemPage } from '../../parts/ItemPage.tsx';
import { PictureField } from '../../parts/PictureField.tsx';
import { S as K } from '../../parts/strings.ts';
import { useDraft, type Draft } from '../../parts/useDraft.ts';
import { useItemId } from '../../parts/useItemId.ts';
import { moveTo, useCategoryOptions } from '../library/CategoryField.tsx';
import { EVERYTHING } from '../library/find.ts';
import { shelf, useFromTop } from '../library/shelf.ts';
import { Look } from '../library/Tiles.tsx';
import { ColorField } from '../themes/ColorField.tsx';
import { changeOf, mustBeThere } from './changes.ts';
import { GoesDialog } from './GoesDialog.tsx';
import { NamedRows } from './NamedRows.tsx';
import { P, S } from './strings.ts';
import { useChanges } from './useChanges.ts';
import { useNeeds } from './useNeeds.ts';
import { useRehome } from './useRehome.ts';
import { Uses } from './Uses.tsx';
import './categories.css';

export function Screen() {
  const address = useItemId('category');
  return <CategoryPage key={address.id} {...address} />;
}

/** A colour that few of the others have. */
function freshColor(categories: readonly Category[]): string {
  const uses = (color: string) => categories.filter((one) => one.color.toLowerCase() === color.toLowerCase()).length;
  return [...SWATCHES].sort((a, b) => uses(a.color) - uses(b.color))[0].color;
}

function CategoryPage({ id, isNew }: { id: string; isNew: boolean }) {
  const { categories } = useLibrary().catalog;
  const create = () => zCategory.parse({ id, name: {}, order: 1 + Math.max(-1, ...categories.map(({ order }) => order)), color: freshColor(categories) });
  const draft = useDraft('category', id, isNew ? create : undefined, { status: 'published' });
  return draft ? <CategoryEditor draft={draft} /> : <NotFound back="/categories" />;
}

const SHOWN = 24;

function CategoryEditor({ draft: whole }: { draft: Draft<'category'> }) {
  const { t, n } = useLocale();
  const { draft, isAsked } = useNeeds(whole, t(whole.data.name).trim() !== '');
  const navigate = useNavigate();
  const { id, data, saved, status, change } = draft;
  const resources = useItems('resource');
  const things = useMemo(() => resources.filter((thing) => thing.data.category === id), [resources, id]);
  const [moving, setMoving] = useState<'move' | 'delete' | null>(null);
  const name = t(data.name);
  useFromTop();

  const show = (category: string) => {
    shelf.search = { ...EVERYTHING, category };
  };
  return (
    <ItemPage
      draft={draft}
      back="/categories"
      title={name || t(S.addCategory)}
      onDelete={things.length > 0 ? () => setMoving('delete') : undefined}
      aside={
        <Panel title={t(S.forTeachers)}>
          <OnTheShelf category={data} count={things.length} />
        </Panel>
      }
    >
      <Panel title={t(S.look)}>
        <LocalizedField label={t(K.name)} layout="stack" value={data.name} onChange={(value) => change({ name: value })} error={isAsked && !name && t(K.missing)} />
        <ColorField label={t(K.color)} value={data.color} onChange={(color) => change({ color })} sample={name || t(S.addCategory)} />
        <PictureField label={t(S.cover)} help={t(S.coverHelp)} kinds={null} value={data.coverId} onChange={(coverId) => change({ coverId })} />
      </Panel>
      <Shelves draft={draft} things={things} onShow={show} />
      {saved && (
        <Panel
          title={
            <>
              {t(S.thingsHere)} <span className="panel-count">{n(things.length)}</span>
            </>
          }
          actions={
            things.length > 0 && (
              <Button size="sm" icon="category" onClick={() => setMoving('move')}>
                {t(S.moveAll)}
              </Button>
            )
          }
        >
          {things.length === 0 ? (
            <p className="quiet">{t(S.nothingHere)}</p>
          ) : (
            <div className="shelf-things">
              {status !== 'published' && <p className="quiet">{t(S.namelessShelf)}</p>}
              <ul>
                {things.slice(0, SHOWN).map((thing) => (
                  <li key={thing.id}>
                    <a href={`#${editorPath('resource', thing.id)}`} title={t(thing.data.name)} aria-label={t(thing.data.name) || thing.id}>
                      <Look resource={thing.data} />
                    </a>
                  </li>
                ))}
              </ul>
              <LinkButton variant="quiet" href="#/library" iconEnd="next" onClick={() => show(id)}>
                {t(S.showThere)}
              </LinkButton>
            </div>
          )}
        </Panel>
      )}
      {moving && (
        <MoveThings
          category={data}
          things={things}
          onClose={() => setMoving(null)}
          onDelete={
            moving === 'delete'
              ? () => {
                  // The category is about to go, and its unsaved changes with it.
                  flushSync(draft.reset);
                  void navigate('/categories');
                }
              : undefined
          }
        />
      )}
    </ItemPage>
  );
}

/** The shelf between its neighbours, as teachers see it when they look for pictures. */
function OnTheShelf({ category, count }: { category: Category; count: number }) {
  const library = useLibrary();
  const resources = useItems('resource');
  const { id, name, color, coverId } = category;
  const cards = useMemo(() => {
    const others = library.catalog.categories.filter((one) => one.id !== id);
    const all = [...others, category].sort((a, b) => a.order - b.order);
    const at = Math.max(0, Math.min(all.indexOf(category) - 2, all.length - 5));
    return all.slice(at, at + 5).map((one) => {
      const members = resources.filter(({ data }) => data.category === one.id);
      return { id: `category:${one.id}` as const, name: one.name, color: one.color, cover: library.resource(one.coverId ?? '') ?? members[0]?.data, count: one === category ? count : members.length };
    });
  }, [library, resources, id, name, color, coverId, count]);
  return (
    <div className="shelf-preview" inert>
      <ShelfList look="rows" current={`category:${id}`} onOpen={() => {}} shelves={{ categories: cards, sets: [], own: [] }} />
    </div>
  );
}

type Part = Category['subcategories'][number];

/** The parts of a large category, such as "Farm" and "Sea" for animals. */
function Shelves({ draft, things, onShow }: { draft: Draft<'category'>; things: readonly AdminItem<'resource'>[]; onShow(category: string): void }) {
  const { t, tn } = useLocale();
  const { id, data, change } = draft;
  const parts = data.subcategories;
  const [leaving, setLeaving] = useState<Part | null>(null);
  const inPart = (part: string) => things.filter((thing) => thing.data.subcategory === part);
  const setParts = (subcategories: Part[]) => change({ subcategories });
  const goes = useRehome(draft, {
    has: ({ subcategories }, part) => subcategories.some((one) => one.id === part),
    partOf: (thing) => (thing.category === id ? thing.subcategory : null),
    put: (thing, home) => ({ ...thing, subcategory: home }),
  });
  const nameOf = (part: Part) => t(part.name) || t(S.noName);
  const drop = (part: Part) => setParts(parts.filter((one) => one.id !== part.id));
  return (
    <Panel title={t(S.shelves)} description={t(S.shelvesText)}>
      <NamedRows
        items={parts}
        onChange={setParts}
        detail={(part) => <Uses count={inPart(part.id).length} onShow={() => onShow(`${id}/${part.id}`)} />}
        addLabel={t(S.addShelf)}
        create={() => ({ id: newId('part'), name: {} })}
        onRemove={(part) => {
          if (inPart(part.id).length > 0) return setLeaving(part);
          goes(part.id, null);
          drop(part);
        }}
      />
      {leaving && (
        <GoesDialog
          title={t(S.removeOne, { name: nameOf(leaving) })}
          text={tn(P.shelfThings, inPart(leaving.id).length)}
          label={t(S.partTo)}
          options={[{ value: '', label: t(S.noPart) }, ...parts.filter((part) => part.id !== leaving.id).map((part) => ({ value: part.id, label: nameOf(part) }))]}
          confirmLabel={t(S.remove)}
          onClose={() => setLeaving(null)}
          onGo={(home) => {
            goes(leaving.id, home || null);
            drop(leaving);
            setLeaving(null);
          }}
        />
      )}
    </Panel>
  );
}

interface MoveThingsProps {
  category: Category;
  things: readonly AdminItem<'resource'>[];
  onClose(): void;
  /** Deletes the category as well. Called before that, because its page goes too. */
  onDelete?(): void;
}

/** Everything in a category goes to another one. Exists as long as it is open. */
function MoveThings({ category, things, onClose, onDelete }: MoveThingsProps) {
  const { t, tn } = useLocale();
  const { catalog } = useLibrary();
  const workspace = useWorkspace();
  const { run } = useChanges();
  const options = useCategoryOptions(catalog).filter(({ value }) => value.split('/')[0] !== category.id);
  const go = (place: string) => {
    onClose();
    onDelete?.();
    // Somebody else may have put something in it a moment ago. That comes along.
    const make = () => {
      mustBeThere(workspace, 'category', place.split('/')[0]);
      const newest = workspace.all('resource');
      const all = newest.map(({ data }) => data);
      const change = newest.filter(({ data }) => data.category === category.id).map((thing) => changeOf(thing, (data) => moveTo(data, place, all)));
      return { change, remove: onDelete ? [{ kind: 'category' as const, id: category.id }] : [] };
    };
    const name = options.find(({ value }) => value === place)!.label.trim();
    void run({ kinds: ['category', 'resource'], make }, ({ after }) => {
      if (onDelete) return t(S.goneCategory, { name: t(category.name) });
      return after.length > 0 ? tn(P.moved, after.length, { name }) : null;
    });
  };
  return (
    <GoesDialog
      title={onDelete ? t(K.deleteTitle, { name: t(category.name) }) : t(S.moveTitle)}
      text={tn(P.goAlong, things.length)}
      label={t(S.toCategory)}
      options={options}
      confirmLabel={t(onDelete ? S.moveAndDelete : S.moveAll)}
      isMove={!onDelete}
      onClose={onClose}
      onGo={go}
    />
  );
}
