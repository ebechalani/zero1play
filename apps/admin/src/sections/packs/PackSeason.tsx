import { useLocale } from '@zero1/i18n';
import type { PackItem } from '@zero1/core';
import { Field, SelectField, Toggle } from '@zero1/ui';
import { S as K } from '../../parts/strings.ts';
import { S } from './strings.ts';

type Season = NonNullable<PackItem['season']>;
const two = (value: number) => String(value).padStart(2, '0');

/**
 * The shared SeasonField promises that everybody still finds the thing outside of its season.
 * That is true for collections. A pack is only offered in its season (packages/core/src/content/offer.ts).
 */
export function PackSeason({ value, onChange }: { value: Season | null | undefined; onChange(season: Season | null): void }) {
  const { t } = useLocale();
  return (
    <>
      <Toggle label={t(K.season)} help={t(S.seasonHelp)} checked={Boolean(value)} onChange={(on) => onChange(on ? { from: '12-01', to: '01-06' } : null)} />
      {value && (
        <div className="field-pair">
          <Day label={t(K.firstDay)} value={value.from} onChange={(from) => onChange({ ...value, from })} />
          <Day label={t(K.lastDay)} value={value.to} onChange={(to) => onChange({ ...value, to })} />
        </div>
      )}
    </>
  );
}

function Day({ label, value, onChange }: { label: string; value: string; onChange(day: string): void }) {
  const { t, lang } = useLocale();
  const [month, day] = value.split('-').map(Number);
  // A leap year, so that 29 February exists.
  const daysIn = (which: number) => new Date(2028, which, 0).getDate();
  const names = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-LB' : lang, { month: 'long' });
  const upTo = (count: number, name: (one: number) => string) => Array.from({ length: count }, (_, i) => ({ value: String(i + 1), label: name(i + 1) }));
  return (
    <Field label={label} group>
      <div className="field-day">
        <SelectField label={t(K.day)} hideLabel value={String(day)} onChange={(next) => onChange(`${two(month)}-${two(Number(next))}`)} options={upTo(daysIn(month), String)} />
        <SelectField
          label={t(K.month)}
          hideLabel
          value={String(month)}
          onChange={(next) => onChange(`${two(Number(next))}-${two(Math.min(day, daysIn(Number(next))))}`)}
          options={upTo(12, (one) => names.format(new Date(2028, one - 1, 1)))}
        />
      </div>
    </Field>
  );
}
