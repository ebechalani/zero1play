import type { ReactNode } from 'react';
import { Icon } from '@zero1/art';
import type { LocalizedText, ResourceKind } from '@zero1/core';
import { Picture, useLibrary } from '@zero1/engine-sdk';
import { useLocale } from '@zero1/i18n';
import { useResourcePicker } from '@zero1/studio';
import { Button, Field, IconButton } from '@zero1/ui';
import { S } from './strings.ts';

interface PictureFieldProps {
  label: string;
  help?: ReactNode;
  /** When the title of the panel already says it. */
  hideLabel?: boolean;
  value: string | null | undefined;
  onChange(id: string | null): void;
  kinds: readonly ResourceKind[] | null;
  /** Leaves out the button that empties it. */
  required?: boolean;
  /** Title of the picker. The label, when there is none. */
  title?: LocalizedText;
}

/** One picture, background or character from the library. */
export function PictureField({ label, help, hideLabel, value, onChange, kinds, required = false, title }: PictureFieldProps) {
  const { t } = useLocale();
  const library = useLibrary();
  const { pick, picker } = useResourcePicker();
  const resource = value ? library.resource(value) : undefined;
  const choose = async () => {
    const ids = await pick({ title: title ?? label, kinds, max: 1, selected: value ? [value] : [] });
    if (ids?.[0]) onChange(ids[0]);
  };
  return (
    <Field label={label} help={help} hideLabel={hideLabel} group>
      <div className="picture-field">
        <button type="button" className="picture-field-look" onClick={choose} aria-label={`${label}: ${t(resource?.name) || t(S.nothing)}`}>
          {resource ? <Picture resource={resource} still /> : <Icon name="image" />}
        </button>
        <div>
          <strong>{t(resource?.name) || (value ? value : t(S.nothing))}</strong>
          <div className="page-actions">
            <Button size="sm" onClick={choose}>
              {t(value ? S.change : S.choose)}
            </Button>
            {value && !required && <IconButton size="sm" icon="close" label={t(S.removeOne, { name: t(resource?.name) || value })} onClick={() => onChange(null)} />}
          </div>
        </div>
      </div>
      {picker}
    </Field>
  );
}

interface PicturesFieldProps extends Omit<PictureFieldProps, 'value' | 'onChange' | 'required'> {
  value: readonly string[];
  onChange(ids: string[]): void;
  max: number;
}

/** Many pictures from the library. Shown in the order in which they were chosen. */
export function PicturesField({ label, help, hideLabel, value, onChange, kinds, max, title }: PicturesFieldProps) {
  const { t } = useLocale();
  const library = useLibrary();
  const { pick, picker } = useResourcePicker();
  const choose = async () => {
    const ids = await pick({ title: title ?? label, kinds, min: 0, max, selected: value });
    if (ids) onChange(ids);
  };
  return (
    <Field label={label} help={help} hideLabel={hideLabel} group>
      <ul className="pictures-field">
        {value.map((id) => {
          const resource = library.resource(id);
          const name = t(resource?.name) || id;
          return (
            <li key={id}>
              <a href={`#/library/${encodeURIComponent(id)}`} title={name}>
                <Picture resource={resource} still />
              </a>
              <button type="button" aria-label={t(S.removeOne, { name })} onClick={() => onChange(value.filter((other) => other !== id))}>
                <Icon name="close" />
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className="pictures-field-add" onClick={choose}>
            <Icon name="plus" />
            <span>{t(S.addPictures)}</span>
          </button>
        </li>
      </ul>
      {picker}
    </Field>
  );
}
