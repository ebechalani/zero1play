import { useState } from 'react';
import { LANG_INFO, type Lang, type LocalizedText, type ResourceNote } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { Button, Dialog, SelectField, TextField, useToast } from '@zero1/ui';
import { useStudio } from '../host.tsx';
import { S } from './strings.ts';

export type GapField = { kind: 'name'; lang: Lang } | { kind: 'attribute'; attributeId: string };

/** What is not known about a picture yet. */
export interface Gap {
  resourceId: string;
  fields: GapField[];
  /** What becomes possible with it. */
  unlocks?: LocalizedText[];
}

const keyOf = (resourceId: string, field: GapField) => `${resourceId}|${field.kind === 'name' ? field.lang : `@${field.attributeId}`}`;

/** Names and facts to fill in, one picture after the other. */
export function GapFields({ gaps, values, onChange }: { gaps: readonly Gap[]; values: Record<string, string>; onChange(values: Record<string, string>): void }) {
  const { t } = useLocale();
  const library = useLibrary();
  return (
    <ul className="ed-gaps">
      {gaps.map(({ resourceId, fields, unlocks }) => {
        const resource = library.resource(resourceId);
        const name = t(resource?.name);
        return (
          <li key={resourceId}>
            <span className="ed-gap-picture">
              <Picture resource={resource} still alt={name} />
            </span>
            <div className="ed-gap-fields">
              {fields.map((field) => {
                const key = keyOf(resourceId, field);
                const set = (value: string) => onChange({ ...values, [key]: value });
                if (field.kind === 'name') {
                  const { nativeName, dir } = LANG_INFO[field.lang];
                  return <TextField key={key} label={t(S.nameIn, { language: nativeName })} lang={field.lang} dir={dir} maxLength={60} value={values[key] ?? ''} onChange={set} />;
                }
                const attribute = library.catalog.attributes.find(({ id }) => id === field.attributeId);
                if (!attribute) return null;
                return (
                  <SelectField
                    key={key}
                    label={t(attribute.name)}
                    value={values[key] ?? ''}
                    onChange={set}
                    options={[{ value: '', label: '–' }, ...attribute.values.map((value) => ({ value: value.id, label: t(value.name) }))]}
                  />
                );
              })}
              {unlocks && unlocks.length > 0 && <small>{t(S.makes, { games: unlocks.map((text) => t(text)).join(' · ') })}</small>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The notes that keep what was filled in. */
export function notesFrom(gaps: readonly Gap[], values: Record<string, string>): { resourceId: string; change: Partial<Omit<ResourceNote, 'id'>> }[] {
  return gaps.flatMap(({ resourceId, fields }) => {
    const name: LocalizedText = {};
    const attributes: Record<string, string> = {};
    for (const field of fields) {
      const value = values[keyOf(resourceId, field)]?.trim();
      if (!value) continue;
      if (field.kind === 'name') name[field.lang] = value;
      else attributes[field.attributeId] = value;
    }
    const change = { ...(Object.keys(name).length > 0 && { name }), ...(Object.keys(attributes).length > 0 && { attributes }) };
    return Object.keys(change).length > 0 ? [{ resourceId, change }] : [];
  });
}

export function useSaveGaps(): (gaps: readonly Gap[], values: Record<string, string>) => Promise<boolean> {
  const { t } = useLocale();
  const { notes } = useStudio();
  const toast = useToast();
  return async (gaps, values) => {
    try {
      for (const { resourceId, change } of notesFrom(gaps, values)) await notes.annotate(resourceId, change);
      return true;
    } catch (error) {
      console.error('The names could not be saved.', error);
      toast.error(t(S.failed));
      return false;
    }
  };
}

/** Asks for everything that is missing at once. */
export function GapsDialog({ gaps, onClose }: { gaps: readonly Gap[] | null; onClose(): void }) {
  const { t } = useLocale();
  const save = useSaveGaps();
  const [values, setValues] = useState<Record<string, string>>({});
  const [asked, setAsked] = useState(gaps);
  if (gaps !== asked) {
    setAsked(gaps);
    if (gaps) setValues({});
  }
  const submit = async () => {
    if (gaps && (await save(gaps, values))) onClose();
  };
  return (
    <Dialog
      open={gaps !== null}
      onClose={onClose}
      icon="edit"
      title={t(S.gapsTitle)}
      description={t(S.gapsText)}
      onSubmit={() => void submit()}
      footer={
        <>
          <Button onClick={onClose}>{t(S.cancel)}</Button>
          <Button variant="primary" type="submit">
            {t(S.save)}
          </Button>
        </>
      }
    >
      <GapFields gaps={gaps ?? []} values={values} onChange={setValues} />
    </Dialog>
  );
}
