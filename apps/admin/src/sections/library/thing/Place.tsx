import { useState } from 'react';
import { Icon } from '@zero1/art';
import { RESOURCE_KINDS, type Resource, type ResourceKind } from '@zero1/core';
import { useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Field, Panel, SelectField } from '@zero1/ui';
import { moveTo, placeOf, useCategoryOptions } from '../CategoryField.tsx';
import { NO_CATEGORY } from '../find.ts';
import { KINDS, S as L } from '../strings.ts';
import { TagsField } from '../TagsField.tsx';
import { ThingPicker } from '../ThingPicker.tsx';
import { Look } from '../Tiles.tsx';
import { S } from './strings.ts';
import type { Change } from './usePicture.ts';

/** Its shelf, what kind of thing it is, the words that find it, and what goes well with it. */
export function Place({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t } = useLocale();
  const library = useLibrary();
  const { catalog } = library;
  const categories = useCategoryOptions(catalog);
  const isPlaced = catalog.categories.some(({ id }) => id === data.category);
  return (
    <Panel title={t(S.belongs)}>
      <div className="library-pair">
        <SelectField
          label={t(L.category)}
          data-gap="category"
          value={isPlaced ? placeOf(data) : NO_CATEGORY}
          onChange={(place) => onChange(moveTo(data, place, library.resources()))}
          options={[...(isPlaced ? [] : [{ value: NO_CATEGORY, label: t(L.noCategory) }]), ...categories]}
        />
        <SelectField<ResourceKind> label={t(L.kind)} value={data.kind} onChange={(kind) => onChange({ kind })} options={RESOURCE_KINDS.map((kind) => ({ value: kind, label: t(KINDS[kind]) }))} />
      </div>
      <TagsField label={t(L.tags)} help={t(L.tagHelp)} value={data.tags} onChange={(tags) => onChange({ tags })} />
      <Related data={data} onChange={(related) => onChange({ related })} />
    </Panel>
  );
}

function Related({ data, onChange }: { data: Resource; onChange(ids: string[]): void }) {
  const { t } = useLocale();
  const library = useLibrary();
  const [picking, setPicking] = useState(false);
  const { related } = data;
  return (
    <Field label={t(S.related)} help={t(S.relatedHelp)} optional group>
      <ul className="pictures-field">
        {related.map((id) => {
          const thing = library.resource(id);
          const name = t(thing?.name) || id;
          return (
            <li key={id}>
              <a href={`#/library/${encodeURIComponent(id)}`} title={name}>
                {thing ? <Look resource={thing} /> : <Icon name="link-off" />}
              </a>
              <button type="button" aria-label={t(S.removeRelated, { name })} onClick={() => onChange(related.filter((other) => other !== id))}>
                <Icon name="close" />
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className="pictures-field-add" onClick={() => setPicking(true)}>
            <Icon name="plus" />
            <span>{t(S.addRelated)}</span>
          </button>
        </li>
      </ul>
      {picking && <ThingPicker open title={t(S.related)} isOffered={({ id }) => id !== data.id && !related.includes(id)} onPick={(id) => onChange([...related, id].slice(-40))} onClose={() => setPicking(false)} />}
    </Field>
  );
}
