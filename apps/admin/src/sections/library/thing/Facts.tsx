import { useDeferredValue, useMemo, useState } from 'react';
import { Icon } from '@zero1/art';
import { PICTURE_KINDS, runMagic, type Attribute, type Resource } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Chip, Panel } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { useCategoryName } from '../CategoryField.tsx';
import { S } from './strings.ts';
import type { Change } from './usePicture.ts';

/** About as many as a teacher puts into one game. */
const NEIGHBOURS = 11;
const SHOWN = 6;
/** A fact is usual when this share of the others on the shelf has it. */
const USUAL = 0.25;

/** Others from the same shelf. Those with the most facts come first: they are what a game would be made with. */
function neighboursOf({ id, category, subcategory }: Resource, resources: readonly Resource[]): Resource[] {
  const near = (one: Resource) => (subcategory && one.subcategory === subcategory ? 100 : 0) + Object.keys(one.attributes).length;
  return resources.filter((one) => one.id !== id && one.category === category && PICTURE_KINDS.includes(one.kind)).sort((a, b) => near(b) - near(a) || (a.id < b.id ? -1 : 1));
}

/** Facts for sorting games, and what becomes possible with them. */
export function Facts({ data, onChange }: { data: Resource; onChange: Change }) {
  const { t, lang } = useLocale();
  const library = useLibrary();
  const { engines } = useWorkspace();
  const { catalog } = library;
  const nameOf = useCategoryName();
  const [all, setAll] = useState(false);
  const resources = library.resources();
  const { id, category, subcategory } = data;
  const shelf = useMemo(() => neighboursOf(data, resources), [id, category, subcategory, resources]);

  // Typing a name must not wait for this.
  const settled = useDeferredValue(data);
  const { possible, unlocks } = useMemo(() => {
    const { ideas, missing } = runMagic({ resources: [settled, ...shelf.slice(0, NEIGHBOURS)], catalog, engines, lang });
    const gaps = missing.find(({ resourceId }) => resourceId === id)?.gaps ?? [];
    return {
      possible: ideas.filter(({ engineId, config }) => engines[engineId].resourceIds(config).includes(id)),
      unlocks: new Map(gaps.flatMap(({ field, unlocks: titles }) => (field.kind === 'attribute' ? [[field.attributeId, titles] as const] : []))),
    };
  }, [settled, shelf, catalog, engines, lang, id]);

  const isUsual = ({ id: fact }: Attribute) => data.attributes[fact] !== undefined || unlocks.has(fact) || shelf.filter(({ attributes }) => attributes[fact] !== undefined).length > shelf.length * USUAL;
  const usual = useMemo(() => new Set(catalog.attributes.filter(isUsual).map((attribute) => attribute.id)), [catalog.attributes, shelf, id]);
  const shown = catalog.attributes.filter((attribute) => all || usual.has(attribute.id) || data.attributes[attribute.id] !== undefined);
  const set = (fact: string, value: string, on: boolean) => {
    const { [fact]: _, ...others } = data.attributes;
    onChange({ attributes: on ? { ...others, [fact]: value } : others });
  };
  return (
    <Panel title={t(S.facts)} description={t(S.factsText)}>
      <div className="library-facts">
        {shown.map((attribute) => {
          const titles = data.attributes[attribute.id] === undefined ? unlocks.get(attribute.id) : undefined;
          return (
            <div key={attribute.id} role="group" aria-labelledby={`fact-${attribute.id}`}>
              <strong id={`fact-${attribute.id}`}>{t(attribute.name)}</strong>
              <div>
                <div className="library-chips">
                  {attribute.values.map(({ id: value, name, color, iconId }) => {
                    const icon = iconId ? library.resource(iconId) : undefined;
                    return (
                      <Chip
                        key={value}
                        label={t(name)}
                        color={icon ? undefined : color}
                        picture={icon && <Picture resource={icon} still alt="" />}
                        selected={data.attributes[attribute.id] === value}
                        onSelect={(on) => set(attribute.id, value, on)}
                      />
                    );
                  })}
                </div>
                {titles && (
                  <p className="library-unlocks">
                    <Icon name="magic" />
                    <span>
                      {t(S.unlocks)} {titles.slice(0, 2).map((title) => t(title)).join(' · ')}
                    </span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!all && shown.length < catalog.attributes.length && (
        <Button size="sm" icon="plus" onClick={() => setAll(true)}>
          {t(S.moreFacts)}
        </Button>
      )}
      <div className="library-possible" role="status">
        <h3>{t(S.possible, { name: nameOf(data) ?? '' })}</h3>
        {possible.length === 0 ? (
          <p className="quiet">{t(S.nothingPossible)}</p>
        ) : (
          <ul>
            {possible.slice(0, SHOWN).map((idea) => (
              <li key={idea.id}>
                <Icon name="check" />
                {t(idea.title)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
