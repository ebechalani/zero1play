import { useMemo, useState, type ReactNode } from 'react';
import { RESOURCE_KINDS, searchKey, type AgeRange, type Difficulty, type Resource, type ResourceKind, type Status } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { LEVEL_NAMES, LEVELS, useLocale } from '@zero1/i18n';
import { Button, Checkbox, Chip, Field, SelectField, Segmented } from '@zero1/ui';
import { AgeField } from '../../parts/fields.tsx';
import { S as K } from '../../parts/strings.ts';
import { moveTo, placeOf, useCategoryOptions } from './CategoryField.tsx';
import { groupBy, NO_CATEGORY, type Thing } from './find.ts';
import { RightsField } from './RightsField.tsx';
import type { Change } from './save.ts';
import { KINDS, P, S } from './strings.ts';
import { TagsField, useTags } from './TagsField.tsx';
import { useChange } from './useChange.ts';

/** What somebody wants to be different. What is not in here stays as it is. */
interface Wishes {
  place?: string;
  kind?: ResourceKind;
  addTags?: string[];
  dropTags?: string[];
  ageRange?: AgeRange;
  difficulty?: Difficulty;
  worlds?: ReadonlyMap<string, boolean>;
  rights?: Resource['rights'];
  status?: Status;
  inCore?: boolean;
}

function changeFor(wishes: Wishes, resources: readonly Resource[]): Change {
  const { place, kind, addTags = [], dropTags = [], ageRange, difficulty, worlds, rights, status, inCore } = wishes;
  const dropped = new Set(dropTags.map(searchKey));
  return (thing) => {
    const moved = place === undefined ? thing.data : moveTo(thing.data, place, resources);
    const kept = moved.tags.filter((tag) => !dropped.has(searchKey(tag)));
    const has = new Set(kept.map(searchKey));
    return {
      status: status ?? thing.status,
      inCore: inCore ?? thing.inCore,
      data: {
        ...moved,
        ...(kind && { kind }),
        ...(ageRange && { ageRange }),
        ...(difficulty && { difficulty }),
        ...(rights && { rights }),
        tags: addTags.length + dropTags.length > 0 ? [...kept, ...addTags.filter((tag) => !has.has(searchKey(tag)))].slice(0, 40) : moved.tags,
        worlds: worlds ? [...moved.worlds.filter((id) => worlds.get(id) !== false), ...[...worlds].flatMap(([id, on]) => (on && !moved.worlds.includes(id) ? [id] : []))] : moved.worlds,
      },
    };
  };
}

/** What all of them have in common, or undefined when they differ. */
function common<T>(things: readonly Thing[], get: (thing: Thing) => T): T | undefined {
  if (things.length === 0) return undefined;
  const first = get(things[0]);
  return things.every((thing) => JSON.stringify(get(thing)) === JSON.stringify(first)) ? first : undefined;
}

const MIXED = '';
const MOST_TAGS = 16;
/** The same function every time, so that it is called once and not after every change in the form. */
const bringIntoView = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'nearest' });

interface TogetherProps {
  things: readonly Thing[];
  onDone?(): void;
  /** Another way to say where they belong, next to category and tags. */
  belongs?: ReactNode;
  /** Lays out the form and the buttons that go with it. */
  children(form: ReactNode, buttons: ReactNode): ReactNode;
}

/** Changes many things at once. Every field shows what they have in common, and only what is touched is changed. */
export function Together({ things, onDone, belongs, children }: TogetherProps) {
  const { t, tn, n } = useLocale();
  const library = useLibrary();
  const { catalog } = library;
  const change = useChange();
  const { labelOf } = useTags();
  const categories = useCategoryOptions(catalog);
  const [wishes, setWishes] = useState<Wishes>({});
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const wish = (part: Wishes) => setWishes((before) => ({ ...before, ...part }));
  const hasWishes = Object.values(wishes).some((value) => (Array.isArray(value) ? value.length > 0 : value !== undefined));

  const now = useMemo(
    () => ({
      place: common(things, ({ data }) => placeOf(data)),
      kind: common(things, ({ data }) => data.kind),
      ages: common(things, ({ data }) => data.ageRange),
      difficulty: common(things, ({ data }) => data.difficulty),
      rights: common(things, ({ data }) => data.rights),
      status: common(things, ({ status }) => status),
      inCore: common(things, ({ inCore }) => inCore),
      span: [Math.min(...things.map(({ data }) => data.ageRange[0])), Math.max(...things.map(({ data }) => data.ageRange[1]))] as AgeRange,
      // By the word that is read here, since two tags can be the same word in another language.
      tags: [...groupBy(things.flatMap(({ data }) => [...groupBy(data.tags, labelOf)]), ([word]) => word)].sort(([, a], [, b]) => b.length - a.length).slice(0, MOST_TAGS),
      worlds: groupBy(things.flatMap(({ data }) => data.worlds), (id) => id),
    }),
    [things, t],
  );
  const isPlaced = now.place !== undefined && now.place !== NO_CATEGORY;
  const place = wishes.place ?? (isPlaced ? now.place! : MIXED);
  // The kind follows the category, and the form shows it before anything is saved.
  const kindAfter = wishes.kind ?? (wishes.place === undefined ? now.kind : common(things, (thing) => moveTo(thing.data, wishes.place!, library.resources()).kind));
  const ages = wishes.ageRange ?? now.ages;
  const status = wishes.status ?? now.status;

  const apply = async () => {
    setBusy(true);
    const done = await change(things.map(({ id }) => id), changeFor(wishes, library.resources()));
    setBusy(false);
    if (!done) return;
    setWishes({});
    onDone?.();
  };

  const form = (
    <div className="library-form-parts">
      <div className="library-form">
        <SelectField
          label={t(S.category)}
          value={place}
          onChange={(next) => wish({ place: next === MIXED ? undefined : next })}
          options={[{ value: MIXED, label: t(now.place === undefined ? S.different : S.noCategory), disabled: isPlaced }, ...categories]}
        />
        <TagsField label={t(S.addTags)} value={wishes.addTags ?? []} onChange={(addTags) => wish({ addTags })} />
        {now.tags.length > 0 && (
          <Field label={t(S.removeTags)} group className="library-tags">
            <div className="library-chips">
              {now.tags.map(([word, uses]) => {
                const tags = uses.flatMap(([, some]) => some);
                const isDropped = wishes.dropTags?.includes(tags[0]) ?? false;
                return (
                  <Chip
                    key={word}
                    icon="tag"
                    className={isDropped ? 'library-chip-dropped' : undefined}
                    label={things.length > 1 ? `${word} ${n(uses.length)}` : word}
                    selected={isDropped}
                    onSelect={(on) => wish({ dropTags: on ? [...(wishes.dropTags ?? []), ...tags] : wishes.dropTags?.filter((tag) => !tags.includes(tag)) })}
                  />
                );
              })}
            </div>
          </Field>
        )}
        {belongs}
        <RightsField value={wishes.rights ?? now.rights ?? null} onChange={(rights) => wish({ rights })} />
      </div>
      <div className="library-form">
        {ages ? (
          <AgeField value={ages} onChange={(ageRange) => wish({ ageRange })} />
        ) : (
          <Field label={t(K.ages)} group>
            <div className="library-mixed">
              <span>
                {t(S.different)}: {n(now.span[0])}–{n(now.span[1])}
              </span>
              <Button size="sm" onClick={() => wish({ ageRange: now.span })}>
                {t(K.change)}
              </Button>
            </div>
          </Field>
        )}
        <Segmented
          label={t(K.status)}
          help={status && t(K[`${status}Help`])}
          value={status ?? null}
          onChange={(next) => wish({ status: next })}
          options={(['draft', 'published', 'hidden'] as const).map((value) => ({ value, label: t(K[value]) }))}
        />
        <Button variant="quiet" icon={more ? 'chevron-up' : 'chevron-down'} aria-expanded={more} onClick={() => setMore(!more)}>
          {t(S.lessOften)}
        </Button>
      </div>
      {more && (
        <div className="library-form-more" ref={bringIntoView}>
          <SelectField<ResourceKind | ''>
            label={t(S.kind)}
            value={kindAfter ?? ''}
            onChange={(kind) => wish({ kind: kind || undefined })}
            options={[...(kindAfter ? [] : [{ value: '' as const, label: t(S.different) }]), ...RESOURCE_KINDS.map((kind) => ({ value: kind, label: t(KINDS[kind]) }))]}
          />
          <Segmented
            label={t(S.difficulty)}
            value={wishes.difficulty === undefined && now.difficulty === undefined ? null : (String(wishes.difficulty ?? now.difficulty) as `${Difficulty}`)}
            onChange={(level) => wish({ difficulty: Number(level) as Difficulty })}
            options={LEVELS.map((level) => ({ value: `${level}` as const, label: t(LEVEL_NAMES[level]) }))}
          />
          <Segmented
            label={t(S.whoGets)}
            value={wishes.inCore === undefined && now.inCore === undefined ? null : (wishes.inCore ?? now.inCore) ? 'all' : 'packs'}
            onChange={(who) => wish({ inCore: who === 'all' })}
            options={[
              { value: 'all', label: t(S.everybody) },
              { value: 'packs', label: t(S.onlyPacks) },
            ]}
          />
          <Field label={t(S.worlds)} help={t(S.worldsHelp)} group>
            <div className="library-worlds">
              {catalog.worlds.map(({ id, name }) => {
                const wanted = wishes.worlds?.get(id);
                const count = now.worlds.get(id)?.length ?? 0;
                return (
                  <Checkbox
                    key={id}
                    label={t(name)}
                    checked={wanted ?? count === things.length}
                    mixed={wanted === undefined && count > 0 && count < things.length}
                    onChange={(on) => wish({ worlds: new Map(wishes.worlds).set(id, on) })}
                  />
                );
              })}
            </div>
          </Field>
        </div>
      )}
    </div>
  );
  const buttons = (
    <>
      {hasWishes && (
        <Button variant="quiet" onClick={() => setWishes({})}>
          {t(S.reset)}
        </Button>
      )}
      <Button variant="primary" disabled={!hasWishes || things.length === 0} loading={busy} onClick={() => void apply()}>
        {tn(P.change, things.length)}
      </Button>
    </>
  );
  return children(form, buttons);
}
